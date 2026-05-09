/**
 * init-db.js – Inicializa la BD PostgreSQL y crea el usuario admin
 *
 * Uso: npm run init-db
 *
 * Requiere DATABASE_URL en .env apuntando a tu Postgres (local o Railway).
 * Crea tablas si no existen, inserta usuario admin y semilla del catalogo.json.
 */

import 'dotenv/config';
import pg from 'pg';
import bcrypt from 'bcryptjs';
import { existsSync, readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const { Pool } = pg;
const __dirname = dirname(fileURLToPath(import.meta.url));

if (!process.env.DATABASE_URL) {
  console.error('[ERROR] DATABASE_URL no está configurada en .env');
  process.exit(1);
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL?.includes('railway') || process.env.NODE_ENV === 'production'
    ? { rejectUnauthorized: false }
    : false,
});

console.log('Inicializando base de datos PostgreSQL...');
console.log('URL:', process.env.DATABASE_URL.replace(/:\/\/[^@]+@/, '://***@'));

const client = await pool.connect();

try {
  // ── Crear tablas ──────────────────────────────────────────────────────────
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
  console.log('[OK] Tablas listas.');

  // ── Usuario admin ─────────────────────────────────────────────────────────
  const adminUsuario  = process.env.ADMIN_USUARIO  || 'admin';
  const adminPassword = process.env.ADMIN_PASSWORD || 'onepace123';
  const hash = await bcrypt.hash(adminPassword, 10);

  await client.query(`
    INSERT INTO users (usuario, password_hash, is_admin)
    VALUES ($1, $2, TRUE)
    ON CONFLICT (usuario) DO UPDATE
      SET password_hash = EXCLUDED.password_hash,
          is_admin      = TRUE
  `, [adminUsuario, hash]);
  console.log(`[OK] Usuario admin "${adminUsuario}" listo.`);

  // ── Seed catálogo desde catalogo.json ────────────────────────────────────
  const catalogoPath = join(__dirname, 'catalogo.json');
  if (existsSync(catalogoPath)) {
    const { rows } = await client.query('SELECT COUNT(*)::int AS n FROM arcos');
    if (rows[0].n === 0) {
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
      console.log(`[OK] Catálogo importado (${catalogo.length} arcos).`);
    } else {
      console.log(`[INFO] Tabla arcos ya tiene datos (${rows[0].n} arcos). Seed omitido.`);
    }
  } else {
    console.log('[INFO] catalogo.json no encontrado. Puedes añadir episodios desde el panel admin.');
  }

  console.log('\nBase de datos inicializada correctamente.');
  console.log(`Admin: ${adminUsuario}  |  Pass: ${adminPassword}`);

} catch (err) {
  console.error('\n[ERROR] No se pudo inicializar la base de datos:', err.message);
  process.exit(1);
} finally {
  client.release();
  await pool.end();
}

process.exit(0);
