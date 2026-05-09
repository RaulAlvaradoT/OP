# One Pace Moderno

Plataforma web PWA para visualizar el anime **One Pace** (One Piece editado sin relleno), con episodios alojados en Pixeldrain. Reemplaza el repositorio OP-VIEJO con tecnologías modernas y sincronización de progreso en la nube.

## Stack tecnológico

| Capa | Tecnología |
|------|-----------|
| Frontend | React 18 · Vite · Tailwind CSS |
| Backend | Express.js (mismo proceso) |
| Base de datos | Turso (SQLite edge) · `@libsql/client` |
| Auth | JWT · Códigos de invitación |
| PWA | Service Worker · manifest.json |
| Despliegue | Railway |

---

## Estructura del proyecto

```
├── public/
│   ├── manifest.json        # Manifiesto PWA
│   ├── serviceWorker.js     # Service Worker (Cache First para shell)
│   └── icons/
│       └── icon.svg         # Icono SVG (reemplazar con PNGs para producción)
├── src/
│   ├── components/          # Componentes React
│   │   ├── Login.jsx
│   │   ├── Home.jsx
│   │   ├── Navbar.jsx
│   │   ├── ArcoAcordeon.jsx
│   │   ├── TarjetaEpisodio.jsx
│   │   ├── ContinuarViendo.jsx
│   │   ├── Buscador.jsx
│   │   └── Spinner.jsx
│   ├── contexts/
│   │   └── AuthContext.jsx  # Estado global de autenticación
│   ├── hooks/
│   │   ├── useCatalogo.js   # Descarga el catálogo JSON
│   │   └── useProgreso.js   # Gestiona el progreso del usuario
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── server.js                # Backend Express (API + estáticos en prod)
├── init-db.js               # Script de inicialización de la BD
├── schema.sql               # Esquema SQL de referencia
├── catalogo.example.json    # Ejemplo de estructura del catálogo
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── package.json
└── .env.example
```

---

## Configuración inicial

### 1. Clonar e instalar dependencias

```bash
git clone https://github.com/TU_USUARIO/onepace-moderno.git
cd onepace-moderno
npm install
```

### 2. Variables de entorno

Copia el archivo de ejemplo y edítalo:

```bash
cp .env.example .env
```

| Variable | Descripción | Requerida |
|----------|-------------|-----------|
| `TURSO_DATABASE_URL` | URL de Turso (ej: `libsql://nombre.turso.io`) | Sí (producción) |
| `TURSO_AUTH_TOKEN` | Token de autenticación de Turso | Sí (producción) |
| `JWT_SECRET` | Secreto para firmar tokens JWT (mínimo 32 chars aleatorios) | Sí |
| `PORT` | Puerto del servidor (defecto: 3000) | No |
| `VITE_CATALOGO_URL` | URL raw de GitHub del catálogo JSON | Sí |

> **Generar JWT_SECRET seguro:**
> ```bash
> node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
> ```

### 3. Configurar Turso

#### Instalar CLI y crear base de datos

```bash
# Instalar Turso CLI
curl -sSfL https://get.tur.so/install.sh | bash

# Iniciar sesión
turso auth login

# Crear base de datos
turso db create onepace

# Obtener URL de conexión
turso db show onepace --url

# Crear token de autenticación
turso db tokens create onepace
```

Copia los valores al `.env`.

#### Inicializar tablas y código de prueba

```bash
npm run init-db
```

Esto crea las tablas `users` y `progreso`, e inserta el código `TEST123` para desarrollo.

#### Agregar más códigos de invitación

```bash
# Via CLI de Turso
turso db shell onepace "INSERT INTO users (codigo) VALUES ('MICODIGO');"

# O via script (modifica init-db.js temporalmente)
```

### 4. Catálogo de episodios

Crea un archivo `catalogo.json` en un repositorio de GitHub (puede ser privado, pero el archivo debe ser accesible via raw).

Estructura:

```json
[
  {
    "nombre": "Nombre del arco",
    "portada": "https://url-imagen-16-9.jpg",
    "episodios": [
      { "nombre": "1", "id": "IdPixeldrain" },
      { "nombre": "2", "id": "OtroId" }
    ]
  }
]
```

La URL raw de GitHub tiene el formato:
```
https://raw.githubusercontent.com/USUARIO/REPO/main/catalogo.json
```

Configura esta URL en `VITE_CATALOGO_URL` en tu `.env`.

### 5. Iconos PWA

El icono SVG en `public/icons/icon.svg` es un placeholder. Para producción, genera PNGs:

```bash
# Opción A: usando svgexport (Node.js)
npm install -g svgexport
svgexport public/icons/icon.svg public/icons/icon-192.png 192:192
svgexport public/icons/icon.svg public/icons/icon-512.png 512:512

# Opción B: usando Inkscape
inkscape public/icons/icon.svg -w 192 -h 192 -o public/icons/icon-192.png
inkscape public/icons/icon.svg -w 512 -h 512 -o public/icons/icon-512.png
```

O usa cualquier convertidor online (SVG → PNG).

---

## Desarrollo local

```bash
npm run dev
```

Inicia en paralelo:
- **Express** en `http://localhost:3000` (API)
- **Vite** en `http://localhost:5173` (Frontend)

Vite hace proxy de `/api/*` → Express automáticamente.

Accede en `http://localhost:5173` y usa el código `TEST123` para iniciar sesión.

> **Sin Turso configurado:** el servidor usará automáticamente `local.db` (SQLite local). Ejecuta `npm run init-db` primero.

---

## Build y producción local

```bash
# Compilar el frontend
npm run build

# Iniciar el servidor (sirve el frontend compilado + API)
npm start
```

El servidor Express detecta la carpeta `dist/` y la sirve automáticamente junto con la API.

---

## Despliegue en Railway

1. **Subir a GitHub:**
   ```bash
   git add .
   git commit -m "Initial commit"
   git push origin main
   ```

2. **Crear proyecto en Railway:**
   - Ir a [railway.app](https://railway.app) → New Project → Deploy from GitHub
   - Seleccionar el repositorio

3. **Configurar variables de entorno en Railway:**
   - En el panel del servicio → Variables
   - Agregar todas las variables de `.env.example` con sus valores reales

4. **Railway detectará y usará automáticamente:**
   - Build: `npm run build` (definido en package.json)
   - Start: `node server.js`
   - Puerto: asignado via `$PORT`

> Railway ejecuta `npm run build` antes de `npm start` si hay un script `build`.  
> Si no lo hace automáticamente, en Railway → Settings → Deploy → configura:  
> - **Build command:** `npm run build`  
> - **Start command:** `npm start`

---

## Esquema de base de datos

```sql
-- Usuarios (códigos de invitación)
CREATE TABLE users (
  id         INTEGER   PRIMARY KEY AUTOINCREMENT,
  codigo     TEXT      UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Progreso: un registro por usuario
CREATE TABLE progreso (
  user_id     INTEGER PRIMARY KEY,
  episodio_id TEXT    NOT NULL,
  updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);
```

---

## API

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| `POST` | `/api/verificar` | No | Valida código de invitación, retorna JWT |
| `GET` | `/api/progreso` | Bearer JWT | Obtiene el último episodio visto |
| `POST` | `/api/progreso` | Bearer JWT | Guarda el último episodio visto |

### Ejemplo: Verificar código

```bash
curl -X POST http://localhost:3000/api/verificar \
  -H "Content-Type: application/json" \
  -d '{"codigo": "TEST123"}'

# Respuesta: { "valido": true, "token": "eyJ..." }
```

### Ejemplo: Guardar progreso

```bash
curl -X POST http://localhost:3000/api/progreso \
  -H "Authorization: Bearer eyJ..." \
  -H "Content-Type: application/json" \
  -d '{"episodioId": "HtN3xmzQ"}'
```

---

## Seguridad

- Los códigos de invitación se insertan **manualmente**; no hay registro público.
- Los tokens JWT tienen **expiración de 30 días**.
- Todas las consultas SQL usan **parámetros preparados** (prevención de SQL injection).
- El frontend no expone secretos (las variables `VITE_*` son públicas por diseño).
- Mantén `JWT_SECRET` y `TURSO_AUTH_TOKEN` **fuera del control de versiones** (en `.env`, que está en `.gitignore`).

---

## Licencia

Proyecto privado. One Pace es un fan project sin afiliación oficial con Toei Animation o Eiichiro Oda.
#   O P  
 