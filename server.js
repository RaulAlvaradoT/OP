/**
 * server.js – Backend de One Pace
 *
 * Stack: Express.js + PostgreSQL (pg) + JWT
 *
 * Rutas públicas:
 *   POST /api/verificar        → login, emite JWT
 *   GET  /api/catalogo         → arcos + episodios desde la BD
 *
 * Rutas autenticadas:
 *   GET  /api/progreso         → último episodio visto
 *   POST /api/progreso         → guarda último episodio visto
 *
 * Rutas admin:
 *   GET    /api/admin/usuarios
 *   POST   /api/admin/usuarios
 *   PATCH  /api/admin/usuarios/:id/password
 *   DELETE /api/admin/usuarios/:id
 *   POST   /api/admin/catalogo/episodio
 *   DELETE /api/admin/catalogo/episodio
 *   DELETE /api/admin/catalogo/arco
 *
 * En producción sirve el frontend compilado desde /dist.
 */

import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import pg from 'pg';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { existsSync, readFileSync, readdirSync } from 'fs';

const { Pool } = pg;

// ─── Paths ────────────────────────────────────────────────────────────────────
const __filename = fileURLToPath(import.meta.url);
const __dirname  = dirname(__filename);
const distPath   = join(__dirname, 'dist');

// ─── Configuración ────────────────────────────────────────────────────────────
const PORT = Number(process.env.PORT) || 3000;

if (!process.env.JWT_SECRET) {
  console.warn('[ADVERTENCIA] JWT_SECRET no configurado. Usando valor inseguro de desarrollo.');
}
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-insecure-change-me';

// ─── Pool PostgreSQL ──────────────────────────────────────────────────────────
if (!process.env.DATABASE_URL) {
  console.warn('[BD] DATABASE_URL no configurada. Asegúrate de definirla en .env');
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL?.includes('railway') || process.env.NODE_ENV === 'production'
    ? { rejectUnauthorized: false }
    : false,
});

// ─── Inicialización de tablas ─────────────────────────────────────────────────
async function initDB() {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id            BIGSERIAL   PRIMARY KEY,
        usuario       TEXT        UNIQUE NOT NULL,
        password_hash TEXT        NOT NULL,
        is_admin      BOOLEAN     NOT NULL DEFAULT FALSE,
        created_at    TIMESTAMPTZ DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS progreso (
        user_id     BIGINT      PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        episodio_id TEXT        NOT NULL,
        updated_at  TIMESTAMPTZ DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS arcos (
        id      SERIAL  PRIMARY KEY,
        nombre  TEXT    NOT NULL UNIQUE,
        portada TEXT    NOT NULL DEFAULT '',
        orden   INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS episodios (
        id            SERIAL  PRIMARY KEY,
        arco_id       INTEGER NOT NULL REFERENCES arcos(id) ON DELETE CASCADE,
        nombre        TEXT    NOT NULL,
        pixeldrain_id TEXT    NOT NULL,
        orden         INTEGER NOT NULL DEFAULT 0,
        UNIQUE(arco_id, pixeldrain_id)
      );
    `);

    await client.query(
      'ALTER TABLE users ADD COLUMN IF NOT EXISTS is_admin BOOLEAN NOT NULL DEFAULT FALSE'
    ).catch(() => {});

    await client.query(
      'ALTER TABLE episodios ADD COLUMN IF NOT EXISTS video_url TEXT'
    ).catch(() => {});

    // Seed: si la tabla arcos está vacía, importar catalogo.json si existe
    const { rows } = await client.query('SELECT COUNT(*)::int AS n FROM arcos');
    if (rows[0].n === 0) {
      const catalogoPath = join(__dirname, 'catalogo.json');
      if (existsSync(catalogoPath)) {
        const catalogo = JSON.parse(readFileSync(catalogoPath, 'utf8'));
        let orden = 0;
        for (const arco of catalogo) {
          const { rows: [arcoRow] } = await client.query(
            'INSERT INTO arcos (nombre, portada, orden) VALUES ($1, $2, $3) RETURNING id',
            [arco.nombre, arco.portada || '', orden++]
          );
          let epOrden = 0;
          for (const ep of arco.episodios || []) {
            await client.query(
              'INSERT INTO episodios (arco_id, nombre, pixeldrain_id, orden) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING',
              [arcoRow.id, ep.nombre, ep.id, epOrden++]
            );
          }
        }
        console.log(`[BD] Catálogo importado desde catalogo.json (${catalogo.length} arcos).`);
      }
    }

    // Seed: crear usuario admin si no existe ningún usuario
    const { rows: usersCount } = await client.query('SELECT COUNT(*)::int AS n FROM users');
    if (usersCount[0].n === 0) {
      const adminUsuario  = process.env.ADMIN_USUARIO  || 'admin';
      const adminPassword = process.env.ADMIN_PASSWORD || 'onepace123';
      const hash = await bcrypt.hash(adminPassword, 10);
      await client.query(
        'INSERT INTO users (usuario, password_hash, is_admin) VALUES ($1, $2, TRUE) ON CONFLICT DO NOTHING',
        [adminUsuario, hash]
      );
      console.log(`[BD] Usuario admin "${adminUsuario}" creado.`);
    }

    console.log('[BD] Tablas listas.');
  } finally {
    client.release();
  }
}

// ─── App Express ──────────────────────────────────────────────────────────────
const app = express();
app.use(cors());
app.use(express.json({ limit: '10kb' }));

// ─── Middleware JWT ───────────────────────────────────────────────────────────
function autenticar(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token de autorización requerido' });
  }
  try {
    req.usuario = jwt.verify(authHeader.slice(7), JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: 'Token inválido o expirado' });
  }
}

function soloAdmin(req, res, next) {
  if (!req.usuario?.is_admin) {
    return res.status(403).json({ error: 'Acceso denegado: se requiere rol admin' });
  }
  next();
}

// ═══════════════════════════════════════════════════════════════════════════════
// RUTAS PÚBLICAS
// ═══════════════════════════════════════════════════════════════════════════════

// Versión del servidor (cambia en cada despliegue → usado por el cliente para
// detectar bundles obsoletos en Android PWA y forzar recarga limpia).
const SERVER_VERSION = Date.now().toString();
app.get('/api/version', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({ version: SERVER_VERSION });
});

// Página de reset de caché del Service Worker.
// La ruta /api/ está en el navigateFallbackDenylist de TODOS los SWs generados,
// así que esta URL NUNCA es interceptada por el SW → siempre llega al servidor.
// El usuario puede visitar /api/reset para forzar la actualización sin tocar ajustes.
app.get('/api/reset', (_req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.send(`<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Actualizando One Pace…</title>
  <style>
    body { background: #0f0f0f; color: #fff; font-family: sans-serif;
           display: flex; align-items: center; justify-content: center;
           min-height: 100vh; margin: 0; text-align: center; }
    p { margin: .4rem 0; }
  </style>
</head>
<body>
  <div>
    <p style="font-size:2rem">⏳</p>
    <p style="font-size:1.2rem;font-weight:600">Actualizando One Pace…</p>
    <p style="color:#888;font-size:.9rem">Limpiando caché del Service Worker</p>
  </div>
  <script>
    (async () => {
      try {
        if ('caches' in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map(k => caches.delete(k)));
        }
        if ('serviceWorker' in navigator) {
          const regs = await navigator.serviceWorker.getRegistrations();
          await Promise.all(regs.map(r => r.unregister()));
        }
      } catch (_) {}
      localStorage.removeItem('app_server_version');
      window.location.replace('/');
    })();
  </script>
</body>
</html>`);
});

app.get('/api/catalogo', async (_req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        a.nombre,
        a.portada,
        COALESCE(
          json_agg(
            json_build_object('nombre', e.nombre, 'id', e.pixeldrain_id, 'video_url', e.video_url)
            ORDER BY e.orden, e.id
          ) FILTER (WHERE e.id IS NOT NULL),
          '[]'::json
        ) AS episodios
      FROM arcos a
      LEFT JOIN episodios e ON e.arco_id = a.id
      GROUP BY a.id, a.nombre, a.portada
      ORDER BY a.orden, a.id
    `);
    res.json(rows);
  } catch (err) {
    console.error('[Error] GET /api/catalogo:', err.message);
    res.status(500).json({ error: 'Error al obtener el catálogo' });
  }
});

app.post('/api/verificar', async (req, res) => {
  const { usuario, password } = req.body || {};

  if (
    !usuario || typeof usuario !== 'string' || usuario.length > 50 ||
    !password || typeof password !== 'string' || password.length > 100
  ) {
    return res.status(400).json({ valido: false, error: 'Credenciales inválidas' });
  }

  try {
    const { rows } = await pool.query(
      'SELECT id, usuario, password_hash, is_admin FROM users WHERE LOWER(usuario) = LOWER($1)',
      [usuario.trim()]
    );

    if (rows.length === 0) {
      await bcrypt.compare(password, '$2a$10$invaliddummyhashXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX');
      return res.json({ valido: false });
    }

    const user = rows[0];
    const coincide = await bcrypt.compare(password, user.password_hash);
    if (!coincide) return res.json({ valido: false });

    const token = jwt.sign(
      { user_id: Number(user.id), usuario: user.usuario, is_admin: user.is_admin === true },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.json({ valido: true, token });
  } catch (err) {
    console.error('[Error] POST /api/verificar:', err.message);
    res.status(500).json({ valido: false, error: 'Error interno del servidor' });
  }
});

// ═══════════════════════════════════════════════════════════════════════════════
// RUTAS AUTENTICADAS
// ═══════════════════════════════════════════════════════════════════════════════

app.get('/api/progreso', autenticar, async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT episodio_id FROM progreso WHERE user_id = $1',
      [req.usuario.user_id]
    );
    res.json({ episodioId: rows[0]?.episodio_id ?? null });
  } catch (err) {
    console.error('[Error] GET /api/progreso:', err.message);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

app.post('/api/progreso', autenticar, async (req, res) => {
  const { episodioId } = req.body || {};
  if (!episodioId || typeof episodioId !== 'string' || episodioId.length > 100) {
    return res.status(400).json({ error: 'episodioId inválido' });
  }

  try {
    await pool.query(`
      INSERT INTO progreso (user_id, episodio_id, updated_at)
      VALUES ($1, $2, NOW())
      ON CONFLICT (user_id) DO UPDATE
        SET episodio_id = EXCLUDED.episodio_id,
            updated_at  = NOW()
    `, [req.usuario.user_id, episodioId]);
    res.json({ ok: true });
  } catch (err) {
    console.error('[Error] POST /api/progreso:', err.message);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// ═══════════════════════════════════════════════════════════════════════════════
// RUTAS ADMIN – USUARIOS
// ═══════════════════════════════════════════════════════════════════════════════

app.get('/api/admin/usuarios', autenticar, soloAdmin, async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT u.id, u.usuario, u.is_admin, u.created_at,
             p.episodio_id, p.updated_at AS progreso_updated_at
      FROM users u
      LEFT JOIN progreso p ON p.user_id = u.id
      ORDER BY u.created_at DESC
    `);
    res.json({ usuarios: rows });
  } catch (err) {
    console.error('[Error] GET /api/admin/usuarios:', err.message);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

app.post('/api/admin/usuarios', autenticar, soloAdmin, async (req, res) => {
  const { usuario: nuevoUsuario, password: nuevaPassword, is_admin = false } = req.body || {};

  if (
    !nuevoUsuario || typeof nuevoUsuario !== 'string' || nuevoUsuario.length > 50 ||
    !nuevaPassword || typeof nuevaPassword !== 'string' || nuevaPassword.length < 4 || nuevaPassword.length > 100
  ) {
    return res.status(400).json({ error: 'Datos inválidos. La contraseña debe tener al menos 4 caracteres.' });
  }

  try {
    const hash = await bcrypt.hash(nuevaPassword, 10);
    await pool.query(
      'INSERT INTO users (usuario, password_hash, is_admin) VALUES ($1, $2, $3)',
      [nuevoUsuario.trim(), hash, !!is_admin]
    );
    res.json({ ok: true, mensaje: `Usuario "${nuevoUsuario}" creado correctamente.` });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: `El usuario "${nuevoUsuario}" ya existe.` });
    }
    console.error('[Error] POST /api/admin/usuarios:', err.message);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

app.patch('/api/admin/usuarios/:id/password', autenticar, soloAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const { password } = req.body || {};

  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'ID inválido' });
  if (!password || typeof password !== 'string' || password.length < 4 || password.length > 100) {
    return res.status(400).json({ error: 'La contraseña debe tener al menos 4 caracteres.' });
  }

  try {
    const hash = await bcrypt.hash(password, 10);
    const { rowCount } = await pool.query(
      'UPDATE users SET password_hash = $1 WHERE id = $2',
      [hash, id]
    );
    if (rowCount === 0) return res.status(404).json({ error: 'Usuario no encontrado' });
    res.json({ ok: true });
  } catch (err) {
    console.error('[Error] PATCH /api/admin/usuarios/:id/password:', err.message);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

app.delete('/api/admin/usuarios/:id', autenticar, soloAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: 'ID inválido' });
  if (id === req.usuario.user_id) return res.status(400).json({ error: 'No puedes eliminarte a ti mismo.' });

  try {
    const { rowCount } = await pool.query('DELETE FROM users WHERE id = $1', [id]);
    if (rowCount === 0) return res.status(404).json({ error: 'Usuario no encontrado' });
    res.json({ ok: true });
  } catch (err) {
    console.error('[Error] DELETE /api/admin/usuarios/:id:', err.message);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
});

// ═══════════════════════════════════════════════════════════════════════════════
// RUTAS ADMIN – CATÁLOGO
// ═══════════════════════════════════════════════════════════════════════════════

app.post('/api/admin/catalogo/episodio', autenticar, soloAdmin, async (req, res) => {
  const { arco, nombre, id, video_url } = req.body || {};

  if (
    !arco   || typeof arco   !== 'string' || arco.trim().length   === 0 || arco.length   > 120 ||
    !nombre || typeof nombre !== 'string' || nombre.trim().length === 0 || nombre.length > 80
  ) {
    return res.status(400).json({ error: 'Datos inválidos' });
  }
  // Se debe proporcionar id (Pixeldrain) o video_url (URL externa), no ambos vacíos
  const tieneId  = id       && typeof id       === 'string' && id.trim().length       > 0 && id.length       <= 120;
  const tieneUrl = video_url && typeof video_url === 'string' && video_url.trim().length > 0 && video_url.length <= 500;
  if (!tieneId && !tieneUrl) {
    return res.status(400).json({ error: 'Se requiere ID de Pixeldrain o URL externa' });
  }
  if (video_url && !tieneUrl) {
    return res.status(400).json({ error: 'URL externa inválida' });
  }
  // Validar que video_url sea una URL válida si se proporciona
  if (tieneUrl) {
    try { new URL(video_url.trim()); } catch {
      return res.status(400).json({ error: 'URL externa inválida' });
    }
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows: maxOrdenRows } = await client.query('SELECT COALESCE(MAX(orden), -1) AS m FROM arcos');
    const { rows: [arcoRow] } = await client.query(`
      INSERT INTO arcos (nombre, portada, orden)
      VALUES ($1, '', $2)
      ON CONFLICT (nombre) DO UPDATE SET nombre = EXCLUDED.nombre
      RETURNING id
    `, [arco.trim(), maxOrdenRows[0].m + 1]);

    const { rows: maxEpRows } = await client.query(
      'SELECT COALESCE(MAX(orden), -1) AS m FROM episodios WHERE arco_id = $1',
      [arcoRow.id]
    );

    // Si no hay id de Pixeldrain, generar uno único
    const epPixelId = tieneId ? id.trim() : `ext_${crypto.randomUUID()}`;
    const epVideoUrl = tieneUrl ? video_url.trim() : null;

    await client.query(
      'INSERT INTO episodios (arco_id, nombre, pixeldrain_id, video_url, orden) VALUES ($1, $2, $3, $4, $5)',
      [arcoRow.id, nombre.trim(), epPixelId, epVideoUrl, maxEpRows[0].m + 1]
    );

    await client.query('COMMIT');
    res.json({ ok: true });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') return res.status(409).json({ error: 'Ya existe un episodio con ese ID en este arco' });
    console.error('[Error] POST /api/admin/catalogo/episodio:', err.message);
    res.status(500).json({ error: 'Error al modificar el catálogo' });
  } finally {
    client.release();
  }
});

app.delete('/api/admin/catalogo/episodio', autenticar, soloAdmin, async (req, res) => {
  const { arco, id } = req.body || {};
  if (!arco || typeof arco !== 'string' || !id || typeof id !== 'string') {
    return res.status(400).json({ error: 'Datos inválidos' });
  }

  try {
    const { rowCount } = await pool.query(`
      DELETE FROM episodios
      WHERE pixeldrain_id = $1
        AND arco_id = (SELECT id FROM arcos WHERE nombre = $2)
    `, [id, arco]);
    if (rowCount === 0) return res.status(404).json({ error: 'Episodio no encontrado' });
    res.json({ ok: true });
  } catch (err) {
    console.error('[Error] DELETE /api/admin/catalogo/episodio:', err.message);
    res.status(500).json({ error: 'Error al modificar el catálogo' });
  }
});

/**
 * GET /api/admin/portadas
 * Si R2_PUBLIC_URL y R2_BUCKET están configurados, devuelve URLs de R2.
 * Si no, lista las imágenes locales en public/Portadas/.
 */
app.get('/api/admin/portadas', autenticar, soloAdmin, (_req, res) => {
  // Prioridad: R2
  if (process.env.R2_PUBLIC_URL && process.env.R2_BUCKET) {
    const base = process.env.R2_PUBLIC_URL.replace(/\/$/, '');
    const nombres = ['ARABASTA','CAKE','Dressrosa','DRUM','EASTBLUE','GYOJIN',
                     'MARINEFORD','PUNK','SKYPIEA','THRILLER','WANO','WATER7','ZOU'];
    // Intentar listar desde disco para obtener nombres reales de archivos
    const portadasDir = join(__dirname, 'public', 'Portadas');
    try {
      const files = readdirSync(portadasDir)
        .filter(f => /\.(png|jpe?g|webp|gif|avif)$/i.test(f))
        .sort();
      return res.json({ portadas: files.map(f => `${base}/Portadas/${f}`) });
    } catch {
      // Si no hay archivos locales, devolver URLs conocidas de R2
      return res.json({ portadas: nombres.map(n => `${base}/Portadas/${n}.png`) });
    }
  }

  // Fallback: archivos locales
  const portadasDir = join(__dirname, 'public', 'Portadas');
  try {
    const files = readdirSync(portadasDir)
      .filter(f => /\.(png|jpe?g|webp|gif|avif)$/i.test(f))
      .sort();
    res.json({ portadas: files.map(f => `/Portadas/${f}`) });
  } catch {
    res.json({ portadas: [] });
  }
});

/**
 * POST /api/admin/catalogo/arco
 * Body: { nombre, portada? }
 * Crea un arco vacío (sin episodios) al final de la lista.
 */
app.post('/api/admin/catalogo/arco', autenticar, soloAdmin, async (req, res) => {
  const { nombre, portada } = req.body || {};
  if (!nombre || typeof nombre !== 'string' || nombre.trim().length === 0 || nombre.length > 120) {
    return res.status(400).json({ error: 'Nombre inválido' });
  }
  const client = await pool.connect();
  try {
    const { rows } = await client.query('SELECT COALESCE(MAX(orden), -1) AS m FROM arcos');
    await client.query(
      'INSERT INTO arcos (nombre, portada, orden) VALUES ($1, $2, $3)',
      [nombre.trim(), (portada || '').trim(), rows[0].m + 1]
    );
    res.json({ ok: true });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Ya existe un arco con ese nombre' });
    console.error('[Error] POST /api/admin/catalogo/arco:', err.message);
    res.status(500).json({ error: 'Error al crear arco' });
  } finally {
    client.release();
  }
});

/**
 * PATCH /api/admin/catalogo/arco
 * Body: { arco, nuevoNombre?, intercambiarCon? }
 * Renombra un arco y/o intercambia su orden con otro.
 */
app.patch('/api/admin/catalogo/arco', autenticar, soloAdmin, async (req, res) => {
  const { arco, nuevoNombre, nuevaPortada, intercambiarCon } = req.body || {};
  if (!arco || typeof arco !== 'string') return res.status(400).json({ error: 'Datos inválidos' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    if (nuevoNombre !== undefined) {
      if (typeof nuevoNombre !== 'string' || nuevoNombre.trim().length === 0 || nuevoNombre.length > 120) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'nuevoNombre inválido' });
      }
      const { rowCount } = await client.query(
        'UPDATE arcos SET nombre = $1 WHERE nombre = $2',
        [nuevoNombre.trim(), arco]
      );
      if (rowCount === 0) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'Arco no encontrado' }); }
    }

    if (nuevaPortada !== undefined) {
      if (typeof nuevaPortada !== 'string' || nuevaPortada.length > 400) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'nuevaPortada inválida' });
      }
      const nombreFinal = nuevoNombre ? nuevoNombre.trim() : arco;
      const { rowCount } = await client.query(
        'UPDATE arcos SET portada = $1 WHERE nombre = $2',
        [nuevaPortada.trim(), nombreFinal]
      );
      if (rowCount === 0) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'Arco no encontrado' }); }
    }

    if (intercambiarCon !== undefined) {
      if (typeof intercambiarCon !== 'string') {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'intercambiarCon inválido' });
      }
      const nombreActual = nuevoNombre ? nuevoNombre.trim() : arco;
      const { rows } = await client.query(
        'SELECT nombre, orden FROM arcos WHERE nombre = ANY($1)',
        [[nombreActual, intercambiarCon]]
      );
      if (rows.length !== 2) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'Arco no encontrado' }); }
      const [a, b] = rows[0].nombre === nombreActual ? [rows[0], rows[1]] : [rows[1], rows[0]];
      await client.query('UPDATE arcos SET orden = $1 WHERE nombre = $2', [b.orden, a.nombre]);
      await client.query('UPDATE arcos SET orden = $1 WHERE nombre = $2', [a.orden, b.nombre]);
    }

    await client.query('COMMIT');
    res.json({ ok: true });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') return res.status(409).json({ error: 'Ya existe un arco con ese nombre' });
    console.error('[Error] PATCH /api/admin/catalogo/arco:', err.message);
    res.status(500).json({ error: 'Error al modificar arco' });
  } finally {
    client.release();
  }
});

app.delete('/api/admin/catalogo/arco', autenticar, soloAdmin, async (req, res) => {
  const { arco } = req.body || {};
  if (!arco || typeof arco !== 'string') return res.status(400).json({ error: 'Datos inválidos' });

  try {
    const { rowCount } = await pool.query('DELETE FROM arcos WHERE nombre = $1', [arco]);
    if (rowCount === 0) return res.status(404).json({ error: 'Arco no encontrado' });
    res.json({ ok: true });
  } catch (err) {
    console.error('[Error] DELETE /api/admin/catalogo/arco:', err.message);
    res.status(500).json({ error: 'Error al modificar el catálogo' });
  }
});

/**
 * PATCH /api/admin/catalogo/episodio
 * Body: { arco, id, nuevoId?, nuevoNombre?, nuevoOrden?, nuevaVideoUrl? }
 * Edita el ID de Pixeldrain, el nombre, el orden o la URL externa de un episodio.
 */
app.patch('/api/admin/catalogo/episodio', autenticar, soloAdmin, async (req, res) => {
  const { arco, id, nuevoId, nuevoNombre, nuevoOrden, nuevaVideoUrl } = req.body || {};

  if (!arco || typeof arco !== 'string' || !id || typeof id !== 'string') {
    return res.status(400).json({ error: 'Datos inválidos' });
  }
  if (nuevoId       !== undefined && (typeof nuevoId       !== 'string' || nuevoId.trim().length       === 0 || nuevoId.length       > 120)) return res.status(400).json({ error: 'nuevoId inválido' });
  if (nuevoNombre   !== undefined && (typeof nuevoNombre   !== 'string' || nuevoNombre.trim().length   === 0 || nuevoNombre.length   > 80))  return res.status(400).json({ error: 'nuevoNombre inválido' });
  if (nuevoOrden    !== undefined && (!Number.isInteger(nuevoOrden) || nuevoOrden < 0))                                                      return res.status(400).json({ error: 'nuevoOrden inválido' });
  if (nuevaVideoUrl !== undefined && nuevaVideoUrl !== null && nuevaVideoUrl !== '') {
    if (typeof nuevaVideoUrl !== 'string' || nuevaVideoUrl.length > 500) return res.status(400).json({ error: 'nuevaVideoUrl inválida' });
    try { new URL(nuevaVideoUrl.trim()); } catch { return res.status(400).json({ error: 'nuevaVideoUrl inválida' }); }
  }

  try {
    const sets   = [];
    const params = [];
    let   p      = 1;

    if (nuevoId       !== undefined) { sets.push(`pixeldrain_id = $${p++}`); params.push(nuevoId.trim()); }
    if (nuevoNombre   !== undefined) { sets.push(`nombre = $${p++}`);        params.push(nuevoNombre.trim()); }
    if (nuevoOrden    !== undefined) { sets.push(`orden = $${p++}`);         params.push(nuevoOrden); }
    // nuevaVideoUrl puede ser string (nueva URL), '' (vaciar) o null (vaciar)
    if (nuevaVideoUrl !== undefined) {
      sets.push(`video_url = $${p++}`);
      params.push(nuevaVideoUrl && nuevaVideoUrl.trim() !== '' ? nuevaVideoUrl.trim() : null);
    }

    if (sets.length === 0) return res.status(400).json({ error: 'Nada que actualizar' });

    params.push(id, arco);
    const { rowCount } = await pool.query(
      `UPDATE episodios SET ${sets.join(', ')}
       WHERE pixeldrain_id = $${p++}
         AND arco_id = (SELECT id FROM arcos WHERE nombre = $${p})`,
      params
    );
    if (rowCount === 0) return res.status(404).json({ error: 'Episodio no encontrado' });
    res.json({ ok: true });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Ya existe un episodio con ese ID en este arco' });
    console.error('[Error] PATCH /api/admin/catalogo/episodio:', err.message);
    res.status(500).json({ error: 'Error al modificar el catálogo' });
  }
});

// ─── Archivos estáticos y SPA catch-all (producción) ─────────────────────────
if (existsSync(distPath)) {
  // Portadas servidas desde public/ (no desde dist/) para no duplicarlas en la imagen
  app.use('/Portadas', express.static(join(__dirname, 'public', 'Portadas'), {
    maxAge: '30d',
    immutable: false,
  }));

  // Manifest explícito para evitar que el catch-all SPA lo intercepte
  app.get('/manifest.webmanifest', (_req, res) => {
    res.setHeader('Content-Type', 'application/manifest+json');
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(join(distPath, 'manifest.webmanifest'));
  });

  app.use(express.static(distPath, {
    setHeaders(res, filePath) {
      if (filePath.endsWith('.webmanifest')) {
        res.setHeader('Content-Type', 'application/manifest+json');
      }
      if (filePath.endsWith('sw.js') || filePath.endsWith('serviceWorker.js') || filePath.endsWith('registerSW.js')) {
        res.setHeader('Service-Worker-Allowed', '/');
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      }
      if (filePath.includes('workbox-')) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      }
    },
  }));
  app.get('*', (_req, res) => res.sendFile(join(distPath, 'index.html')));
}

// ─── Arranque ─────────────────────────────────────────────────────────────────
initDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Servidor One Pace corriendo en http://localhost:${PORT}`);
      if (!existsSync(distPath)) {
        console.log('Modo desarrollo: sirviendo solo API (frontend en Vite :5173)');
      }
    });
  })
  .catch((err) => {
    console.error('[FATAL] No se pudo inicializar la base de datos:', err.message);
    process.exit(1);
  });
