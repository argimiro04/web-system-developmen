# 03 — Base de datos (PostgreSQL)

Peso en la nota: base de datos (1 punto).

## Esquema mínimo

```
users 1 ──── N <entidad principal>     (definida en 04-entidad.md)
```

| Tabla | Columnas |
|---|---|
| `users` | `id SERIAL PK`, `name VARCHAR(100) NOT NULL`, `email VARCHAR(255) NOT NULL UNIQUE`, `password_hash VARCHAR(255) NOT NULL`, `created_at TIMESTAMPTZ NOT NULL DEFAULT now()` |
| `<entidad>` | `id SERIAL PK`, `user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE`, campos propios, `created_at`, `updated_at` |

## Requisitos

### REQ-DB-01 [O] PostgreSQL
- Conexión con `pg` (`Pool`) configurada solo por variables de entorno (`DATABASE_URL`).

### REQ-DB-02 [O] Esquema normalizado con al menos 2 tablas relacionadas
- Al menos `users` y la entidad principal, en 3FN (sin datos duplicados entre tablas).

### REQ-DB-03 [O] Relaciones y restricciones
- Claves foráneas con `ON DELETE` explícito, `NOT NULL` donde corresponda, `UNIQUE` en `users.email`, y `CHECK` para los rangos de valores de la entidad.
- Dado un insert que viola una restricción, entonces la base de datos lo rechaza aunque la validación de la API fallara.

### REQ-DB-04 [O] Migraciones
- Scripts SQL numerados en `backend/db/migrations/` (`001_create_users.sql`, `002_create_<entidad>.sql`...).
- `npm run migrate` los aplica en orden, una sola vez cada uno (tabla de control `schema_migrations`).
- `npm run seed` carga datos de ejemplo **ficticios**; las contraseñas del seed se leen de una variable de entorno o se documentan como de demo en el README.

### REQ-DB-05 [O] Consultas parametrizadas
- 🔒 Todas las consultas usan parámetros (`$1, $2...`). Ningún dato de entrada se concatena ni se interpola en el SQL.
- Dado `grep` de `query(\`` con `${` en `backend/`, entonces no hay resultados.
- Dado un payload de SQL injection en cualquier campo, entonces se guarda o se busca como texto literal y no altera la consulta (lo verifica el pentester).

### REQ-DB-06 [O] Base de datos de tests separada
- Los tests usan su propia base de datos (`.env.test`) y la dejan limpia entre tests.

### REQ-DB-07 [R] Índices
- Índice en la columna `user_id` de la entidad (se filtra por ella en todas las consultas).
