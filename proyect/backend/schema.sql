-- Esquema de la base de datos. db.js lo ejecuta al arrancar: crea las tablas si no existen.

CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  email         TEXT    NOT NULL UNIQUE CHECK (email = lower(trim(email)) AND length(email) <= 255),
  password_hash TEXT    NOT NULL,
  created_at    TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS games (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  title      TEXT    NOT NULL CHECK (length(title) BETWEEN 1 AND 100),
  platform   TEXT    NOT NULL CHECK (platform IN ('PC', 'PlayStation', 'Xbox', 'Switch', 'Otra')),
  status     TEXT    NOT NULL DEFAULT 'pendiente' CHECK (status IN ('pendiente', 'jugando', 'terminado')),
  created_at TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS games_user_id_idx ON games (user_id);
