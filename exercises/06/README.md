# Ejercicio 06 — Books REST API con PostgreSQL

API REST con Express para gestionar libros `{ id, title, author, year }` guardados en **PostgreSQL**
(el ejercicio 05 los tenía en memoria). El `id` lo genera la base de datos.

## Requisitos

- Node (`nvm use`, versión en `.nvmrc`)
- Docker (para PostgreSQL)

## Cómo arrancar

```bash
# 1. PostgreSQL en Docker (solo la primera vez; otro día: docker start books-db)
docker run --name books-db -e POSTGRES_PASSWORD=mysecretpassword -p 5432:5432 -d postgres

# 2. Configuración (el .env NO se sube a GitHub)
cp .env.example .env        # Windows: copy .env.example .env

# 3. Dependencias, tabla con datos iniciales y servidor
npm install
npm run seed
npm run dev                 # http://localhost:3000
npm run lint
```

Consola de la base de datos: `docker exec -it books-db psql -U postgres postgres` (`\d books`, `SELECT * FROM books;`, `\q`).

## Endpoints

| Endpoint | Éxito | Errores |
|---|---|---|
| `GET /books` | `200` + array de libros | — |
| `POST /books` | `201` + libro creado | `400` si el body no es un libro válido |
| `GET /books/:id` | `200` + libro | `400` si el id no es válido, `404` si no existe |
| `DELETE /books/:id` | `204` | `400` si el id no es válido, `404` si no existe |

## Estructura y reparto

```
index.js                      → servidor y orden de middlewares (Fase 0, del 05)
routes/bookRoutes.js          → rutas de /books (Fase 0, del 05)
middlewares/                  → logger, unknownEndpoint, errorHandler (Fase 0, del 05)
controllers/bookController.js → handlers de la API (Persona A)
db/bookSchema.js              → esquemas Zod (Persona A)
requests/books.http           → peticiones de prueba (Persona A)
db/pool.js                    → conexión a PostgreSQL con Pool (Persona B)
db/populatedb.js              → script de seed (Persona B)
models/bookModel.js           → consultas SQL parametrizadas (Persona B)
public/                       → página de bienvenida (Persona B)
docs/                         → resúmenes para la exposición
```

Detalles en `CLAUDE.md`.
