# Ejercicio 06 — Books REST API con PostgreSQL

API REST con **Express** para gestionar libros guardados en **PostgreSQL** (Módulo 06, "Databases").
Parte de la API del ejercicio 05, que tenía los libros en memoria: ahora están en una base de datos y
sobreviven a reiniciar el servidor.

Cada libro tiene la forma `{ id, title, author, year }`. El `id` lo genera PostgreSQL (`SERIAL`) y `year` es un entero.

## Requisitos

- Node (`nvm use`; la versión está en `.nvmrc`)
- Docker

## Cómo arrancar

```bash
# 1. PostgreSQL en Docker (la primera vez; los demás días: docker start books-db)
docker run --name books-db -e POSTGRES_PASSWORD=mysecretpassword -p 5432:5432 -d postgres

# 2. Configuración: copiar la plantilla (el .env NO se sube a GitHub)
cp .env.example .env        # Windows: copy .env.example .env

# 3. Dependencias, tabla con datos iniciales y servidor
npm install
npm run seed                # crea la tabla books con 3 libros (se puede repetir: la recrea)
npm run dev                 # http://localhost:3000
```

Si el puerto 5432 ya está ocupado, arranca el contenedor con `-p 5433:5432` y pon `DB_PORT=5433` en tu `.env`.

| Script | Qué hace |
|---|---|
| `npm run dev` | Servidor con recarga automática (`node --watch --env-file=.env`) |
| `npm start` | Servidor sin recarga |
| `npm run seed` | Borra y recrea la tabla `books` con los datos iniciales |
| `npm run lint` | ESLint |

Consola de la base de datos:

```bash
docker exec -it books-db psql -U postgres postgres
# \d books              estructura de la tabla
# SELECT * FROM books;  contenido
# \q                    salir
```

### Variables de entorno (`.env`)

| Variable | Valor por defecto |
|---|---|
| `PORT` | `3000` |
| `DB_HOST` | `localhost` |
| `DB_PORT` | `5432` |
| `DB_USER` | `postgres` |
| `DB_PASSWORD` | `mysecretpassword` |
| `DB_NAME` | `postgres` |

## Endpoints

| Endpoint | Éxito | Errores |
|---|---|---|
| `GET /books` | `200` + array de libros | — |
| `POST /books` | `201` + libro creado | `400` si el body no es un libro válido |
| `GET /books/:id` | `200` + libro | `400` si el id no es válido · `404` si no existe |
| `DELETE /books/:id` | `204` sin cuerpo | `400` si el id no es válido · `404` si no existe |

Body de `POST /books`:

```json
{ "title": "Dune", "author": "Frank Herbert", "year": 1965 }
```

`title` y `author` son strings no vacíos; `year` es un entero (no vale `"1965"` como string). Si el cliente manda
más campos (por ejemplo `id`), se ignoran.

### Errores

Todos se devuelven en JSON:

| Situación | Código | Cuerpo |
|---|---|---|
| Body inválido (no se inserta nada) | `400` | `{ "error": "invalid book", "issues": [...] }` |
| Id que no es un entero positivo (`/books/abc`) | `400` | `{ "error": "malformed id" }` |
| JSON mal formado | `400` | `{ "error": "malformed JSON" }` |
| Libro inexistente | `404` | `{ "error": "book not found" }` |
| Ruta desconocida | `404` | `{ "error": "unknown endpoint" }` |
| Error de la base de datos (por ejemplo, Postgres parado) | `500` | `{ "error": "internal server error" }` |

Una entrada mala nunca produce un `500`: el body y el id se validan con **Zod** antes de llegar a la base de datos.

## Seguridad: SQL injection

Todas las consultas de `models/bookModel.js` son **parametrizadas**: el SQL lleva `$1`, `$2`… y los valores van
aparte, en un array. PostgreSQL los trata siempre como datos, nunca como código:

```js
pool.query('SELECT id, title, author, year FROM books WHERE id = $1', [id]);
```

Ningún dato de la petición se concatena dentro del texto SQL. Las pruebas están al final de `requests/books.http`:

- `POST` con el título `Robert'); DROP TABLE books; --` → `201`. El título se guarda tal cual y la tabla sigue existiendo.
- `GET /books/1 OR 1=1` → `400 malformed id`. No devuelve todos los libros.
- `DELETE /books/1;DROP TABLE books` → `400 malformed id`.

## Cómo probarlo

Con la extensión **REST Client** de VS Code, abrir `requests/books.http` justo después de `npm run seed` y lanzar
las peticiones de arriba abajo. Cada una indica el resultado esperado. También con `curl`:

```bash
curl -i localhost:3000/books
curl -i -X POST localhost:3000/books -H 'Content-Type: application/json' \
  -d '{"title":"Dune","author":"Frank Herbert","year":1965}'
curl -i localhost:3000/books/abc
```

## Estructura

```
exercises/06/
├── index.js                       servidor y orden de los middlewares
├── routes/bookRoutes.js           rutas de /books
├── controllers/bookController.js  capa HTTP: valida con Zod, llama al modelo, responde
├── db/
│   ├── bookSchema.js              esquemas Zod (libro e id)
│   ├── pool.js                    conexión a PostgreSQL (Pool de pg)
│   └── populatedb.js              script de seed
├── models/bookModel.js            consultas SQL parametrizadas
├── middlewares/                   requestLogger, unknownEndpoint, errorHandler
├── public/                        página de bienvenida (GET /)
├── requests/books.http            peticiones de prueba
├── docs/                          resúmenes de cada parte
└── .env.example                   plantilla de configuración
```

Flujo de una petición: `express.json` → `requestLogger` → `express.static` → `bookRouter` → `bookController`
(Zod) → `bookModel` (SQL con `$1`) → `Pool` → PostgreSQL. Si nada responde, `unknownEndpoint`; si hay un error,
`errorHandler`.

## Reparto

| Parte | Responsable | Archivos | Resumen |
|---|---|---|---|
| Validación y capa HTTP | Persona A | `db/bookSchema.js`, `controllers/bookController.js`, `requests/books.http` | [`docs/RESUMEN_PERSONA_A.md`](docs/RESUMEN_PERSONA_A.md) |
| Base de datos y modelo | Persona B | `db/pool.js`, `db/populatedb.js`, `models/bookModel.js`, `public/` | [`docs/RESUMEN_PERSONA_B.md`](docs/RESUMEN_PERSONA_B.md) |

La especificación completa del reparto está en [`CLAUDE.md`](CLAUDE.md).
