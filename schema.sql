-- ============================================================
-- Esquema de base de datos para One Pace
-- PostgreSQL (Railway)
-- Aplicar con: npm run init-db
-- ============================================================

-- Usuarios
CREATE TABLE IF NOT EXISTS users (
  id            BIGSERIAL   PRIMARY KEY,
  usuario       TEXT        UNIQUE NOT NULL,
  password_hash TEXT        NOT NULL,
  is_admin      BOOLEAN     NOT NULL DEFAULT FALSE,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- Progreso por usuario (último episodio visto)
CREATE TABLE IF NOT EXISTS progreso (
  user_id     BIGINT      PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  episodio_id TEXT        NOT NULL,
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Arcos del catálogo
CREATE TABLE IF NOT EXISTS arcos (
  id      SERIAL  PRIMARY KEY,
  nombre  TEXT    NOT NULL UNIQUE,
  portada TEXT    NOT NULL DEFAULT '',
  orden   INTEGER NOT NULL DEFAULT 0
);

-- Episodios por arco
CREATE TABLE IF NOT EXISTS episodios (
  id            SERIAL  PRIMARY KEY,
  arco_id       INTEGER NOT NULL REFERENCES arcos(id) ON DELETE CASCADE,
  nombre        TEXT    NOT NULL,
  pixeldrain_id TEXT    NOT NULL,
  orden         INTEGER NOT NULL DEFAULT 0,
  UNIQUE(arco_id, pixeldrain_id)
);
