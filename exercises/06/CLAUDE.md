# Ejercicio 06 — Books REST API con PostgreSQL

Especificación del ejercicio 06 para Claude Code. La usan las dos personas del equipo:
cada una abre Claude Code en la **raíz del repo** y dice una de estas tres cosas:

- **"haz el esqueleto"** → Fase 0 (sección 6). Solo se hace **una vez**, antes que nada.
- **"soy la persona A"** → trabajo de la Persona A (sección 7).
- **"soy la persona B"** → trabajo de la Persona B (sección 8).

> **Regla 0 para Claude**: si el usuario no ha dicho cuál de las tres es, **pregúntaselo antes de tocar nada**.
> Nunca hagas el trabajo de la otra persona "para adelantar", aunque parezca que falta.
> Si para avanzar necesitas algo de la otra persona, **para y avisa al usuario**.

> **Regla de seguridad (SQL injection)**: ningún valor que venga de la petición (`params`, `body`, `query`)
> se mete **nunca** dentro del texto de una consulta SQL, ni con `+` ni con template literals (`${...}`).
> Siempre `pool.query('... $1 ...', [valor])`. Ver sección 9. Si Claude ve una consulta que no cumple esto,
> **la corrige o avisa**, aunque sea código del compañero.

Hay que **exponer el ejercicio en clase**: la documentación (sección 12) es parte de la entrega,
no un extra. Una tarea no está terminada hasta que su documentación está escrita.

---

## 1. Enunciado reorganizado (Módulo 06, "Databases")

Coger la API REST de libros del Módulo 05 y guardar los libros en **PostgreSQL** en vez de en memoria.
Cada libro tiene la forma `{ id, title, author, year }`: el `id` lo **genera la base de datos** y `year` es un **entero**.
Va en `/exercises/06/` del repo. Debe demostrar:

- PostgreSQL en Docker y acceso con `psql`.
- Conexión desde Express con `pg` y un **`Pool`**, configurada con variables de entorno (`.env`).
- Capa de **modelo** (`models/bookModel.js`) con las consultas, como en la diapositiva "Creating a model".
- **Consultas parametrizadas** (`$1`, `$2`…) contra **SQL injection** (diapositiva "Parametrization").
- Script de **seed** que crea la tabla y la llena (diapositiva "Populate the db via a script").
- **Validación con Zod** (`safeParse`) antes de tocar la base de datos.

### Endpoints

| Endpoint | Éxito | Errores |
|---|---|---|
| `GET /books` | `200` + array de libros | — |
| `POST /books` | `201` + el libro creado | `400` si el body no es un libro válido |
| `GET /books/:id` | `200` + el libro | `404` si no existe |
| `DELETE /books/:id` | `204` (cuerpo vacío) | `404` si no existe |

### Requisitos (literales del enunciado) y cómo se cumplen

| Requisito | Cómo se cumple | Quién |
|---|---|---|
| Escucha en el **3000** y arranca con `npm run dev` | `index.js` igual que en el 05 + script `dev` con `--env-file=.env` | Fase 0 |
| Conecta con un `pg` **`Pool`** leyendo `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` del `.env` | `db/pool.js` | B |
| **No commitear el `.env`** | `.env` en `.gitignore`; se sube `.env.example` sin secretos reales | Fase 0 |
| `npm run seed` crea la tabla `books` e inserta **al menos 3 libros** | `db/populatedb.js` + script `seed` | B |
| **Consultas parametrizadas** para todo valor que venga de la petición | `models/bookModel.js` (sección 9) | B |
| Validar el body de `POST /books` con **Zod**: `title` y `author` strings no vacíos, `year` entero. Body inválido → `400` con JSON y **no se inserta nada** | `db/bookSchema.js` + `createBook` | A |
| **Nunca caerse ni dar 500 por una entrada mala**: `/books/abc` → `400` o `404` | `idSchema` en `db/bookSchema.js` + controlador | A |
| Rutas desconocidas y libros inexistentes → `404` con JSON `{ "error": "..." }` | `unknownEndpoint` (del 05) + controlador | Fase 0 / A |

---

## 2. Estructura de carpetas y responsables

Se parte del ejercicio 05 (ya mergeado en `main`). Lo nuevo respecto al 05 va marcado con ★.

```
exercises/06/
├── CLAUDE.md                                   → este archivo (no se toca sin avisar)
├── README.md                                   → Fase 0 (base) / Fase 3 (final)
├── .nvmrc, .gitignore                          → Fase 0 (copiados del 05)
├── .env.example ★                              → Fase 0 (plantilla SIN secretos; el .env real no se sube)
├── package.json, package-lock.json, eslint.config.js → Fase 0 (después NADIE los toca)
├── index.js                                    → Fase 0 (copiado del 05, y luego nadie)
├── routes/bookRoutes.js                        → Fase 0 (copiado del 05, y luego nadie)
├── middlewares/*.js                            → Fase 0 (copiados del 05 tal cual, y luego nadie)
├── controllers/bookController.js               → A (Fase 0 deja un stub)
├── db/bookSchema.js ★                          → A (Fase 0 deja un stub)
├── requests/books.http                         → A
├── db/pool.js ★                                → B (Fase 0 deja un stub)
├── db/populatedb.js ★                          → B (Fase 0 deja un stub)
├── models/bookModel.js ★                       → B (Fase 0 deja un stub)   ← sustituye al db.js del 05
├── public/index.html, public/styles.css        → B (Fase 0 los copia del 05)
└── docs/
    ├── RESUMEN_PERSONA_A.md                    → A
    ├── RESUMEN_PERSONA_B.md                    → B
    └── RESUMEN_GENERAL.md                      → Fase 3
```

Reparto en una frase: **A es la capa HTTP y la validación** (qué entra y qué se responde: Zod, códigos de estado,
peticiones de prueba). **B es la capa de datos** (Postgres, `Pool`, seed y las consultas SQL parametrizadas: la parte
de SQL injection).

Tras la Fase 0, **A y B no comparten ningún archivo**. Así las dos ramas se mergean sin conflictos y en cualquier orden.

---

## 3. Contrato común (congelado)

**No se cambia sin avisar al compañero.** Si Claude cree que hay que cambiar algo de aquí, **para y se lo dice al usuario**.

### 3.1 Forma de un libro, tabla y datos iniciales

```js
// CAMBIO respecto al 05: id ahora es NUMBER (lo genera Postgres con SERIAL) y hay campo year (entero).
{ id: 1, title: 'Clean Code', author: 'Robert C. Martin', year: 2008 }
```

Tabla (la crea `db/populatedb.js`):

```sql
CREATE TABLE books (
  id     SERIAL PRIMARY KEY,
  title  text    NOT NULL,
  author text    NOT NULL,
  year   integer NOT NULL
);
```

- `text` y no `varchar(255)`: así un título largo no provoca un error de Postgres (que sería un 500).
- Datos iniciales (las peticiones de prueba de A cuentan con ellos y con que tengan los ids 1, 2 y 3):

| id | title | author | year |
|---|---|---|---|
| 1 | Clean Code | Robert C. Martin | 2008 |
| 2 | The Pragmatic Programmer | Andrew Hunt & David Thomas | 1999 |
| 3 | Eloquent JavaScript | Marijn Haverbeke | 2011 |

- Las respuestas devuelven **solo** `id`, `title`, `author` y `year`.
- `npm run seed` **borra y recrea** la tabla (`DROP TABLE IF EXISTS books;` delante): se puede repetir y los ids vuelven a empezar en 1.
- Ahora los datos **sobreviven** a reiniciar el servidor (están en Postgres). Se pierden si se **borra el contenedor**
  (diapositiva "Initializing the database"); entonces basta con `npm run seed`.

### 3.2 Variables de entorno — `.env.example` (se sube) / `.env` (NO se sube)

```bash
NODE_ENV=development
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=mysecretpassword
DB_NAME=postgres
```

Cada uno hace `cp .env.example .env` (en Windows: `copy .env.example .env`) y, si su Postgres tiene otra contraseña, la cambia **solo en su `.env`**.

### 3.3 Modelo — `models/bookModel.js` (patrón de la diapositiva "Creating a model")

```js
import pool from '../db/pool.js';

async function getBooks()                         // → Promise<Book[]>  (ordenados por id)
async function getBookById(id)                    // id: number ya validado → Promise<Book | null>
async function createBook({ title, author, year }) // datos ya validados por Zod → Promise<Book> (el creado, con su id)
async function deleteBook(id)                     // id: number ya validado → Promise<boolean>: true si borró, false si no existía

export default { getBooks, getBookById, createBook, deleteBook };
```

- El controlador lo importa como `import bookModel from '../models/bookModel.js'`.
- El modelo **no valida** (eso es de A) y **no responde HTTP** (no conoce `request`/`response`).
- Cada función usa `try/catch`, hace `console.error` y relanza `new Error(\`Database error: ...\`, { cause: error })`
  como en las diapositivas. Ese error acaba en el `errorHandler` (500 genérico, sin detalles internos al cliente).

### 3.4 Pool — `db/pool.js` (diapositiva "Setting up the connection")

```js
import { Pool } from 'pg';
export default new Pool({ host: process.env.DB_HOST, user: ..., database: ..., password: ..., port: ... });
```

Variables individuales (no `DATABASE_URL`), porque el enunciado las nombra una a una. Sin `dotenv`: el `.env` lo carga
Node con `--env-file` en los scripts (sección 6).

### 3.5 Esquemas Zod — `db/bookSchema.js` (diapositiva "Validating a Note")

```js
import * as z from 'zod';

export const bookSchema = z.object({ ... });  // title, author: string trim + min(1); year: entero acotado
export const idSchema   = z.coerce.number().int().positive().max(2147483647);  // id de la URL
```

- `bookSchema`: `title` y `author` → `z.string().trim().min(1, '...')`; `year` → `z.number().int().min(-3000).max(new Date().getFullYear())`.
  - El rango de `year` **no es capricho**: sin `max`, un `year` de `10000000000` pasa `int()` pero no cabe en un `integer`
    de Postgres → error de BD → 500. Lo mismo con `id`: `2147483647` es el máximo de `SERIAL`.
  - `year: "1965"` (string) → **400** (el enunciado dice entero). No usar `z.coerce` en el body.
  - `z.object` **descarta** las claves que no están en el esquema: un `id` o un `price` enviados por el cliente desaparecen.
- `idSchema`: `"abc"`, `"0"`, `"-1"`, `"1.5"`, `"99999999999"`, `"1 OR 1=1"` → **no válidos** (comprobado con Zod 4).

### 3.6 Controlador — `controllers/bookController.js` (mismos nombres que en el 05)

```js
export async function getBooks(request, response)
export async function createBook(request, response)
export async function getBookById(request, response)
export async function deleteBook(request, response)
```

`routes/bookRoutes.js` es el del 05 sin cambios.

### 3.7 Orden en `index.js` (igual que el 05; nadie lo cambia)

```js
app.use(express.json());            // 1. parsea el body
app.use(requestLogger);             // 2. log de cada petición
app.use(express.static('public'));  // 3. GET / → public/index.html
app.use('/books', bookRouter);      // 4. la API
app.use(unknownEndpoint);           // 5. nada ha respondido → 404 JSON
app.use(errorHandler);              // 6. errores → JSON (incluidos los de la BD → 500)
```

Express 5 pasa al `errorHandler` los errores de las funciones `async` (si la BD falla), sin `try/catch` en el controlador.

### 3.8 Mensajes de error (exactos)

| Situación | Código | Cuerpo | Quién |
|---|---|---|---|
| Body de `POST` inválido (falta campo, vacío, `year` no entero, sin `Content-Type`…) | `400` | `{ "error": "invalid book", "issues": [...] }` (`issues` = `result.error.issues` de Zod) | A |
| `:id` que no es un entero positivo válido (`abc`, `0`, `1.5`, `1 OR 1=1`…) | `400` | `{ "error": "malformed id" }` | A |
| `GET` o `DELETE` de un id válido que no existe | `404` | `{ "error": "book not found" }` | A |
| Ruta desconocida | `404` | `{ "error": "unknown endpoint" }` | (del 05) |
| JSON mal formado | `400` | `{ "error": "malformed JSON" }` | (del 05) |
| Error de base de datos u otro inesperado | `500` | `{ "error": "internal server error" }` | (del 05) |

---

## 4. Norma de Git (OBLIGATORIA, por encima de cualquier otra instrucción)

1. **NUNCA** trabajar, hacer commit ni push en `main`. Antes de tocar nada: `git branch --show-current`.
   Si es `main`: `git pull` y `git checkout -b <rama>`. Si hay cambios sin commitear de otro ejercicio, **avisar** antes de crear la rama.
2. Ramas:
   - `ex06-esqueleto` → Fase 0
   - `ex06-persona-a` → Persona A
   - `ex06-persona-b` → Persona B
   - `ex06-resumen-general` → Fase 3
3. Commits pequeños con mensajes claros (`feat(ex06): ...`, `docs(ex06): ...`, `fix(ex06): ...`).
4. Al terminar: `git push -u origin <rama>` y abrir un **Pull Request contra `main`** (`gh pr create --base main` si existe `gh`;
   si no, dar al usuario el enlace). Título claro y descripción con qué se ha hecho y cómo probarlo.
5. **NUNCA** hacer merge del PR, `git merge` en `main` ni `git push --force`. **El merge lo hace el responsable del repo.**
6. **No añadir dependencias** después de la Fase 0. Si hiciera falta, parar y avisar.
7. **Nunca** commitear `node_modules/` ni **el `.env`** (lo pide el enunciado). Antes de cada commit: `git status` y comprobar que no aparece `.env`.

---

## 5. Plan y orden

| Fase | Quién | Qué | Tiempo aprox. |
|---|---|---|---|
| — | Los dos, antes de nada | Tener Docker funcionando y un Postgres arrancado (sección 6.0) | 10 min |
| 0 | Una sola persona (recomendado: el responsable del repo) | Esqueleto que arranca: copia del 05 + dependencias + stubs. PR → merge | 30 min |
| 1 | A y B **en paralelo**, cada uno desde `main` actualizado | Su parte + su resumen. PR cada uno → merge | 1,5-2 h |
| 2 | Los dos juntos | Checklist de integración (sección 11.3), incluidas las pruebas de SQL injection | 20 min |
| 3 | Quien termine el último | `RESUMEN_GENERAL.md` + `README.md` final + guion de exposición | 45 min |
| — | Los dos | Ensayar la exposición con la demo | 30 min |

**Por qué hay Fase 0**: el controlador de A importa el modelo de B y el esquema; el modelo de B importa el pool.
Con los stubs, todo existe desde el principio y nadie espera a nadie.

---

## 6. Fase 0 — Esqueleto (rama `ex06-esqueleto`)

### 6.0 Postgres en Docker (cada persona en su máquina)

```bash
docker run --name books-db -e POSTGRES_PASSWORD=mysecretpassword -p 5432:5432 -d postgres
docker ps                                          # comprobar que está "Up"
docker exec -it books-db psql -U postgres postgres # consola psql (\d para ver tablas, \q para salir)
```

- `-d` lo deja en segundo plano y `--name` evita tener que copiar el id del contenedor (las diapositivas usan el id).
- Si ya tienes un Postgres en el 5432 (por ejemplo, el de las notas de clase), **reutilízalo**: la tabla `books` no choca con `notes`.
  Si el puerto está ocupado por otra cosa, usa `-p 5433:5432` y pon `DB_PORT=5433` en **tu** `.env`.
- Para volver a arrancarlo otro día: `docker start books-db`.

### 6.1 Pasos

1. Copiar el 05 sin `node_modules`, sin `docs/` y sin `db.js`:
   ```bash
   mkdir -p exercises/06 && cd exercises/06       # este CLAUDE.md ya está dentro
   cp ../05/{package.json,package-lock.json,eslint.config.js,.nvmrc,.gitignore,index.js} .
   cp -r ../05/{routes,controllers,middlewares,public,requests} .
   ```
2. Ajustar `package.json` (sin comandos interactivos):
   ```bash
   npm pkg set name=books-api-db description="Ejercicio 06: Books REST API con PostgreSQL"
   npm pkg set scripts.dev="node --watch --env-file=.env index.js" \
               scripts.start="node --env-file=.env index.js" \
               scripts.seed="node --env-file=.env db/populatedb.js"
   npm install
   npm install pg zod
   ```
   Comprobar en `package.json`: `express` `^5`, `pg` `^8`, `zod` `^4`.
   `--env-file` es nativo de Node (lo usa la diapositiva del seed): **sin `dotenv`**. Si falta el `.env`, Node avisa
   de que no lo encuentra: el README dice que hay que copiar `.env.example`.
3. `.gitignore`: comprobar que tiene `node_modules/` y `.env` (viene del 05). Crear `.env.example` (sección 3.2) y un `.env` local copiado de él (**sin commitearlo**).
4. Stubs nuevos (A y B los completan sin cambiar nombres ni firmas):
   ```js
   // db/pool.js — TODO Persona B: leer la conexión de process.env (sección 3.4)
   import { Pool } from 'pg';
   export default new Pool();
   ```
   ```js
   // db/populatedb.js — TODO Persona B: DROP + CREATE TABLE books + INSERT de 3 libros (sección 3.1)
   console.log('seed pendiente Persona B');
   ```
   ```js
   // models/bookModel.js — TODO Persona B: consultas parametrizadas
   import pool from '../db/pool.js';
   async function getBooks() { return []; }
   async function getBookById(id) { return null; }
   async function createBook({ title, author, year }) { return { id: 0, title, author, year }; }
   async function deleteBook(id) { return false; }
   export default { getBooks, getBookById, createBook, deleteBook };
   ```
   ```js
   // db/bookSchema.js — TODO Persona A: esquemas Zod (sección 3.5)
   import * as z from 'zod';
   export const bookSchema = z.object({});
   export const idSchema = z.coerce.number();
   ```
   ```js
   // controllers/bookController.js — TODO Persona A (sustituir el del 05 por este stub)
   export async function getBooks(request, response) {
     response.status(501).json({ error: 'pendiente Persona A' });
   }
   // ...igual para createBook, getBookById y deleteBook
   ```
   `npm run lint` puede marcar variables sin usar en los stubs: es esperado y desaparece cuando A y B completan.
5. `public/index.html`: dejar el del 05 (B lo actualiza). `requests/books.http`: dejar el del 05 (A lo reescribe).
6. `README.md` base: qué es, requisitos (Node con `nvm use`, Docker), cómo arrancar Postgres (6.0),
   `cp .env.example .env`, `npm install`, `npm run seed`, `npm run dev`, endpoints, estructura y reparto.
7. Verificar: `npm run dev` arranca en el 3000; `GET /` devuelve la página; `GET /books` → `501` JSON; `GET /xyz` → `404`. Parar el servidor.
8. `git status`: **no** debe aparecer `.env`. Commit, push y PR. **Avisar a los dos de que no empiecen la Fase 1 hasta que esté mergeado.**

---

## 7. Persona A — Validación y controlador (rama `ex06-persona-a`)

Archivos: `db/bookSchema.js`, `controllers/bookController.js`, `requests/books.http`, `docs/RESUMEN_PERSONA_A.md`.

- **`db/bookSchema.js`**: `bookSchema` e `idSchema` exactamente como en la sección 3.5, con mensajes en los `min`
  (ej.: `z.string().trim().min(1, 'Title is required')`).
- **`getBooks`**: `response.json(await bookModel.getBooks())` → `200`.
- **`createBook`** (patrón de "Validating a Note"):
  ```js
  const result = bookSchema.safeParse(request.body);
  if (result.error) {
    return response.status(400).json({ error: 'invalid book', issues: result.error.issues });
  }
  const book = await bookModel.createBook(result.data);   // result.data, NUNCA request.body
  response.status(201).json(book);
  ```
  - Se pasa `result.data` (ya limpio: sin claves extra y con `trim`) y no `request.body`.
  - Sin `Content-Type`, `request.body` es `undefined` en Express 5 → `safeParse(undefined)` falla → `400` (no hace falta `?? {}`).
  - Si la validación falla, se hace `return` **antes** de llamar al modelo: así "no se inserta nada".
- **`getBookById`** y **`deleteBook`**:
  ```js
  const idResult = idSchema.safeParse(request.params.id);
  if (idResult.error) {
    return response.status(400).json({ error: 'malformed id' });
  }
  const id = idResult.data;   // ya es number
  ```
  - `getBookById`: si `bookModel.getBookById(id)` da `null` → `404` + `{ error: 'book not found' }`; si no, `response.json(book)`.
  - `deleteBook`: `false` → `404`; `true` → `response.status(204).end()` (sin cuerpo).
  - **Por qué validar el id**: si `'abc'` llegara a Postgres como parámetro de una columna `integer`, Postgres lanza
    `invalid input syntax for type integer` → 500. El enunciado prohíbe 500 por entrada mala.
- **Siempre `return`** al responder dentro de un `if`.
- **`requests/books.http`** (REST Client), `@baseUrl = http://localhost:3000`, una petición por caso con título
  y el resultado esperado. Suponer que se acaba de hacer `npm run seed`:
  - GET todos · GET `/books/1` · GET `/books/999` (404) · GET `/books/abc` (400 malformed id) · GET `/books/0` (400)
  - POST válido (`"year": 1965`) → 201 con `id` numérico
  - POST sin `title` · sin `author` · `"title": "   "` · sin `year` · `"year": "1965"` (string) · `"year": 1965.5` → 400 `invalid book`
  - POST con `id` y `price` extra → 201 y se ignoran
  - POST sin `Content-Type` → 400 (no 500) · POST con JSON mal formado → 400 `malformed JSON`
  - DELETE `/books/2` (204) · DELETE `/books/2` otra vez (404) · DELETE `/books/abc` (400)
  - **Bloque "SQL injection"** (sección 9.3): los tres ataques con el resultado esperado.
  - GET `/` (página) · GET `/xyz` (404 unknown endpoint)
- **Probar en aislamiento** mientras B no ha terminado: el stub del modelo no guarda nada (devuelve `[]`, `null`, `false`).
  Los 400 sí se pueden probar ya, porque no llegan al modelo. La prueba real es en la Fase 2.

---

## 8. Persona B — Base de datos y modelo (rama `ex06-persona-b`)

Archivos: `db/pool.js`, `db/populatedb.js`, `models/bookModel.js`, `public/index.html`, `public/styles.css`,
`docs/RESUMEN_PERSONA_B.md`.

- **`db/pool.js`**: `new Pool({ host, user, database, password, port })` leyendo `process.env.DB_*` (sección 3.4).
  Un solo `Pool` para toda la app (diapositiva "Two Ways to Connect": Pool para servidores web, Client para scripts).
- **`db/populatedb.js`** (diapositiva "Populate the db via a script"):
  - `#! /usr/bin/env node` + `import pool from './pool.js'`.
  - Un string `SQL` con: `DROP TABLE IF EXISTS books;` → `CREATE TABLE books (...)` (sección 3.1) → `INSERT` de los 3 libros.
    Aquí sí se escribe SQL "a mano" porque **los valores son fijos, no vienen del usuario** (explicarlo en un comentario).
  - `main()`: `console.log('seeding...')`, `await pool.query(SQL)`, `console.log('done')` y **`await pool.end()`**
    (si no, el script se queda colgado unos segundos con la conexión abierta).
  - Si falla (Postgres apagado, contraseña mal): `console.error` con un mensaje claro y `process.exitCode = 1`.
- **`models/bookModel.js`** (la pieza clave de SQL injection, sección 9):
  - `getBooks`: `SELECT id, title, author, year FROM books ORDER BY id` → `result.rows`.
  - `getBookById(id)`: `SELECT ... WHERE id = $1`, `[id]` → `result.rows[0] || null`.
  - `createBook({ title, author, year })`: `INSERT INTO books (title, author, year) VALUES ($1, $2, $3) RETURNING id, title, author, year`,
    `[title, author, year]` → `result.rows[0]`.
    Ojo: la diapositiva "Creating a Note for a User" tiene un fallo (`RETURNING id` y luego `return result.rows[0]` con una
    variable que se llama `insertResult`). Aquí se usa una sola variable `result` y `RETURNING` con las 4 columnas.
  - `deleteBook(id)`: `DELETE FROM books WHERE id = $1`, `[id]` → `return result.rowCount > 0`
    (una sola consulta: no hace falta un `SELECT` antes).
  - Columnas explícitas en vez de `SELECT *`: el contrato dice qué campos se devuelven.
  - `try/catch` en cada función como en las diapositivas (sección 3.3).
- **`public/index.html` / `styles.css`**: actualizar la página del 05: el libro ahora tiene `year`, los datos están en
  PostgreSQL, tabla de endpoints con el nuevo `400` (`invalid book`, `malformed id`). Sin JavaScript.
- **Probar en aislamiento** (el controlador todavía es un stub):
  ```bash
  npm run seed
  docker exec -it books-db psql -U postgres postgres -c "SELECT * FROM books;"
  node --env-file=.env -e "import('./models/bookModel.js').then(async ({ default: m }) => {
    console.log(await m.createBook({ title: \"Robert'); DROP TABLE books; --\", author: 'X', year: 2000 }));
    console.log(await m.getBookById(1), await m.deleteBook(2), await m.deleteBook(2)); // libro, true, false
    console.log(await m.getBooks());   // la tabla sigue existiendo y el título raro está guardado tal cual
    process.exit(0);
  })"
  ```

---

## 9. SQL injection (IMPORTANTE para los dos y para la exposición)

### 9.1 Qué es

Si el texto que manda el usuario se **pega** dentro de la consulta, el usuario puede **cambiar la consulta**.
Ejemplo de la diapositiva "Parametrization":

```js
// MAL — NUNCA hacer esto
pool.query("INSERT INTO books (title) VALUES ('" + title + "')");
pool.query(`SELECT * FROM books WHERE id = ${request.params.id}`);
```

Con `title = "x'); DROP TABLE books; --"` la primera se convierte en
`INSERT INTO books (title) VALUES ('x'); DROP TABLE books; --')` → borra la tabla.
Con `id = "1 OR 1=1"` la segunda devuelve **todos** los libros.

### 9.2 Cómo se evita aquí

1. **Consultas parametrizadas** (la defensa de verdad): `pool.query('... WHERE id = $1', [id])`. `pg` envía el SQL y los
   valores **por separado**; Postgres trata `$1` siempre como un **dato**, nunca como código, contenga lo que contenga.
2. **Validación con Zod** (defensa adicional, no sustituye a lo anterior): el `id` tiene que ser un entero y el body
   tiene que tener la forma correcta. Pero un título como `x'); DROP TABLE books; --` **es un string válido** y Zod lo deja pasar:
   lo que lo hace inofensivo es el `$1`.
3. **No filtrar errores de la BD al cliente**: el `errorHandler` responde un `500` genérico; el mensaje de Postgres solo
   sale por la consola del servidor (darlo al cliente le ayudaría a un atacante a conocer las tablas).

Reglas para el código:

- Toda llamada a `pool.query` que use un dato de la petición lleva `$1, $2...` y el **array de valores** como segundo argumento.
- **Prohibido** `+` o `${...}` dentro del texto SQL de `bookModel.js`. (En `populatedb.js` se permite el template string porque no hay datos del usuario.)
- Los nombres de tablas/columnas no se pueden parametrizar con `$1`: por eso **nunca** salen de la petición (nada de `ORDER BY ${request.query.sort}`).

### 9.3 Pruebas (van en `requests/books.http` de A y en la checklist 11.3)

| Ataque | Resultado esperado |
|---|---|
| `POST /books` con `{ "title": "Robert'); DROP TABLE books; --", "author": "Bobby Tables", "year": 2007 }` | `201`, el título se guarda **literalmente**; después `GET /books` sigue funcionando |
| `GET /books/1 OR 1=1` (en el `.http`: `/books/1%20OR%201=1`) | `400` `{ "error": "malformed id" }` (no devuelve todos los libros) |
| `DELETE /books/1;DROP TABLE books` (en el `.http`: `/books/1%3BDROP%20TABLE%20books`) | `400` `{ "error": "malformed id" }` |

Comprobación en el código: `grep -n "pool.query" models/bookModel.js` → todas las líneas con `$` y un array; ningún `${` ni `+` dentro del SQL.

---

## 10. Reglas de código y flujo de Claude

### 10.1 Reglas

1. **Usar lo del temario del Módulo 06** (y lo del 05): `pg` con `Pool`, `pool.query(text, values)`, `result.rows`,
   `result.rowCount`, `RETURNING`, variables de entorno con `--env-file`, script de seed, Zod con `z.object` y `safeParse`,
   modelo en `models/`, esquemas y pool en `db/`.
2. **No usar**: ORMs (Sequelize, Prisma, Knex), `dotenv` (no hace falta con `--env-file`), `nodemon`, `cors`, `uuid`,
   TypeScript, ni JavaScript en `public/`. Las únicas dependencias son `express`, `pg` y `zod` (+ ESLint de desarrollo).
3. Los datos **solo** se tocan a través de `bookModel`. El controlador nunca llama a `pool` directamente.
4. Todo error sale como JSON con los mensajes exactos de la sección 3.8.
5. Tras enviar una respuesta en una rama, `return`.
6. `npm run lint` **sin errores** antes de abrir el PR.
7. **Comentarios en español** explicando el **porqué** y el concepto del temario (ej.: `// $1: pg manda el valor aparte, así no hay SQL injection`).
   Pensados para leerse en voz alta en la exposición. Sin comentar lo obvio.
8. **Para Claude**: el servidor con `--watch` no termina nunca: arrancarlo en segundo plano, probar con `curl` y **pararlo** al acabar.
   Si Postgres no responde (`ECONNREFUSED`), decirle al usuario que arranque el contenedor (`docker start books-db`); no tocar el código por eso.
   **No imprimir ni commitear el contenido del `.env`.**

### 10.2 Flujo cuando el usuario diga "soy la persona A/B"

1. **Comprobar** que la Fase 0 está mergeada en `main` (existen `exercises/06/models/bookModel.js`, `db/pool.js`, `db/bookSchema.js`). Si no, parar y decirlo.
2. **Comprobar el entorno**: existe `.env` (si no, copiarlo de `.env.example`) y Postgres responde (`docker ps`).
3. **Resumir** al usuario en pocas líneas su parte (archivos, qué hay que hacer, códigos y mensajes de error) y **pedir confirmación**.
4. **Git**: `git checkout main && git pull`, crear su rama (sección 4). `npm install` en `exercises/06`.
5. **Alcance**: tocar **solo** sus archivos (sección 2). Si necesita algo del otro, respetar el contrato; si hay que cambiarlo, parar y avisar.
6. **Implementar** con las reglas de 9 y 10.1, un commit por pieza
   (A: `bookSchema` → GET → POST → GET por id → DELETE → `books.http`; B: `pool` → `populatedb` + seed → `bookModel` → página).
7. **Verificar**: `npm run lint`, su checklist (sección 11). Quitar cualquier código de prueba temporal.
8. **Documentar**: `docs/RESUMEN_PERSONA_X.md` (sección 12.1) en la misma rama.
9. **Entregar**: `git status` (sin `.env`), push y PR contra `main`. **No mergear**: avisar de que está listo.

---

## 11. Checklists

Comandos de referencia (servidor arrancado, recién hecho `npm run seed`):

```bash
curl -i localhost:3000/books
curl -i -X POST localhost:3000/books -H 'Content-Type: application/json' -d '{"title":"Dune","author":"Frank Herbert","year":1965}'
curl -i localhost:3000/books/1
curl -i -X DELETE localhost:3000/books/2
curl -i "localhost:3000/books/1%20OR%201=1"
```

### 11.1 Persona A

- [ ] `GET /books/abc`, `/books/0`, `/books/1.5`, `/books/99999999999` → `400` `malformed id` (nunca 500).
- [ ] `POST` válido → `201` con `{ id, title, author, year }` (`id` número).
- [ ] `POST` con `id` y campo extra → se ignoran.
- [ ] `POST` sin `title` / sin `author` / `"   "` / sin `year` / `year` string / `year` decimal → `400` `invalid book` con `issues`.
- [ ] Tras un `POST` inválido, `GET /books` no tiene ningún libro nuevo ("nothing is inserted").
- [ ] `POST` sin `Content-Type` → `400`, no `500`.
- [ ] `GET /books/999` → `404` `book not found`. `DELETE` existente → `204`; repetido → `404`.
- [ ] El controlador pasa `result.data` al modelo, no `request.body`.
- [ ] `requests/books.http` tiene todos los casos de la sección 7, incluido el bloque de SQL injection.
- [ ] `npm run lint` sin errores.

### 11.2 Persona B

- [ ] `npm run seed` termina solo (no se queda colgado), y se puede ejecutar dos veces seguidas sin error.
- [ ] Tras el seed, `SELECT * FROM books;` en `psql` muestra los 3 libros con ids 1, 2, 3.
- [ ] `createBook` devuelve el libro con su `id` (gracias a `RETURNING`); `deleteBook` da `true` y luego `false`.
- [ ] Insertar el título `Robert'); DROP TABLE books; --` lo guarda literalmente y la tabla sigue existiendo.
- [ ] `grep -n "pool.query" models/bookModel.js`: todas con `$n` + array; ningún `${` ni `+` en el SQL.
- [ ] Con Postgres parado, `GET /books` da `500` `internal server error` (JSON) y el servidor **no se cae**.
- [ ] `.env` no aparece en `git status`; `.env.example` no tiene secretos reales.
- [ ] Página de `/` actualizada (con `year`). `npm run lint` sin errores.

### 11.3 Integración (los dos juntos, sobre `main` con todo mergeado)

- [ ] `npm run seed` y ejecutar `requests/books.http` de arriba abajo: cada respuesta con el código y cuerpo esperados.
- [ ] Crear → aparece en `GET /books` → **reiniciar el servidor** → sigue ahí (persistencia en Postgres).
- [ ] Pruebas de SQL injection de la sección 9.3: la tabla sigue existiendo y `1 OR 1=1` no devuelve todos.
- [ ] Ninguna entrada mala produce un `500` (revisar la consola del servidor).
- [ ] Todos los errores de la sección 3.8 salen en JSON con el mensaje exacto.
- [ ] El repo no contiene ningún `.env` (`git ls-files | grep -i env` → solo `.env.example`).

---

## 12. Documentación para la exposición (OBLIGATORIA)

### 12.1 Resumen individual — `docs/RESUMEN_PERSONA_A.md` / `docs/RESUMEN_PERSONA_B.md`

Cada persona en su rama, dentro de su PR. Secciones:

1. **Qué se ha hecho** (3-5 líneas).
2. **Archivos y funciones** de los que es responsable (tabla).
3. **Explicación paso a paso** de cada función, para contarla en voz alta.
4. **Conceptos del Módulo 06 aplicados** y dónde (sección 13).
5. **Fragmentos clave** de código (2-3) con su explicación.
6. **Decisiones y por qué**. Ejemplos:
   - A: por qué se valida el id con Zod (evitar el 500 de Postgres); por qué `result.data` y no `request.body`; por qué `year` acotado;
     por qué `400 malformed id` y no `404`.
   - B: por qué `Pool` y no `Client`; por qué `RETURNING`; por qué `rowCount` en el `DELETE`; por qué `DROP TABLE IF EXISTS` en el seed;
     por qué `text` y no `varchar(255)`; por qué `--env-file` y no `dotenv`; por qué `.env.example`.
7. **Demo en vivo**: pasos exactos (B: `docker ps`, `npm run seed`, `psql` con `\d books` y `SELECT`, y el ataque de SQL injection).
8. **5-6 preguntas probables del profesor con su respuesta**. Ejemplos:
   - A: ¿Qué diferencia hay entre `parse` y `safeParse`? ¿Qué pasa con los campos que no están en el esquema? ¿Validar con Zod evita
     la SQL injection? (No del todo: un string malicioso puede ser válido; lo que la evita es `$1`.) ¿Qué es `z.coerce`?
   - B: ¿Qué es SQL injection y cómo la evita `pg`? ¿Qué es un `Pool`? ¿Qué hace `SERIAL`? ¿Qué pasa con los datos si borro el
     contenedor? ¿Por qué no se sube el `.env`? ¿Qué hace `docker run -e ... -p 5432:5432`? ¿Por qué no se puede parametrizar un nombre de columna?

### 12.2 Resumen general — `docs/RESUMEN_GENERAL.md` (Fase 3, rama `ex06-resumen-general`)

1. **Visión global** y qué cambia respecto al 05 (memoria → Postgres; `db.js` → `models/` + `db/`; validación a mano → Zod; ids string → number).
2. **Diagrama** en Mermaid:
   ```mermaid
   flowchart LR
     C[Cliente] --> J[express.json]
     J --> L[requestLogger]
     L --> S[express.static]
     S --> R["/books → bookRouter"]
     R --> K[bookController]
     K -- safeParse --> Z{{bookSchema / idSchema<br/>Zod}}
     Z -- inválido --> E400[400 JSON]
     K --> M[bookModel<br/>consultas $1, $2]
     M --> P[(Pool pg)]
     P --> DB[(PostgreSQL<br/>Docker)]
     R -- ninguna ruta --> U[unknownEndpoint 404]
     M -. error BD .-> EH[errorHandler 500]
   ```
3. **Recorrido de una petición**: `POST /books` → Zod → `bookModel.createBook` → `INSERT ... VALUES ($1, $2, $3) RETURNING ...` → `201`.
4. **SQL injection**: resumen de la sección 9 con la demo.
5. **Mapa temario → código** (sección 13, con los archivos reales).
6. **Guion de exposición** (8-10 min):
   - Qué cambia respecto al 05 y arquitectura (1 min, A).
   - Validación con Zod y códigos de estado; por qué `/books/abc` no da 500 (2 min, A).
   - Postgres en Docker, `psql`, `.env` y `Pool` (2 min, B).
   - Seed y modelo; **SQL injection** con demo del ataque (2-3 min, B).
   - Demo en vivo con `books.http` siguiendo la checklist 11.3 (2 min, los dos).
7. **Preguntas probables** juntando las de los dos resúmenes.

### 12.3 `README.md` final (Fase 3, misma rama)

Descripción, requisitos (Node + Docker), arrancar Postgres, `.env`, `npm run seed`, `npm run dev`, `npm run lint`, endpoints,
cómo probar con `requests/books.http`, estructura, reparto A/B y enlaces a los resúmenes.

### 12.4 Pull Requests

Cada PR describe: qué incluye, archivos tocados, cómo probarlo y enlace al resumen correspondiente.

---

## 13. Mapa temario (Módulo 06) → código

| Diapositiva | Dónde se usa | Quién |
|---|---|---|
| Postgres Docker image / `docker exec` / `psql` / `\d` | Sección 6.0, demo de B | Los dos / B |
| Creating a table / SERIAL / NOT NULL / schema violations | `CREATE TABLE books` en `populatedb.js` | B |
| Using PostgreSQL in Express (`pg`) | dependencia `pg` | Fase 0 |
| Two Ways to Connect (Client vs Pool) | `db/pool.js` | B |
| PostgreSQL Connection / Setting up the connection (`.env`) | `.env.example`, `db/pool.js` | Fase 0 / B |
| Creating a model | `models/bookModel.js` | B |
| **Parametrization (SQL injection)** | todas las consultas de `bookModel.js`, sección 9 | B (A lo prueba) |
| Initializing the database / Populate the db via a script | `db/populatedb.js`, script `seed` | B |
| Data validation / Why validate / Zod / `safeParse` | `db/bookSchema.js`, `createBook` | A |
| Validating a Note (400 con `issues`) | `createBook` | A |
| Protecting your secrets (`.env` en `.gitignore`) | `.gitignore`, `.env.example` | Fase 0 |
| (del 05) Routers, controladores, middlewares, `unknownEndpoint`, `errorHandler` | sin cambios | Fase 0 |

---

## 14. Trampas conocidas (diferencias con las diapositivas y el 05)

- La ruta es **`/books`** (no `/api/notes`) y el puerto **3000** (no 3001).
- Los ids ahora son **números** (en el 05 eran strings). `request.params.id` sigue llegando como string: se convierte con `idSchema`.
- Postgres con un parámetro `'abc'` para una columna `integer` **lanza error** → 500 si no se valida antes. Igual con enteros mayores que `2147483647`.
- La diapositiva "Creating a Note for a User" devuelve `result.rows[0]` con una variable llamada `insertResult` y `RETURNING id`: está mal; aquí `RETURNING` las 4 columnas.
- El seed de la diapositiva no cierra el pool: añadir `await pool.end()`.
- El seed de la diapositiva hace `CREATE TABLE` sin `DROP`: la segunda vez falla porque la tabla ya existe. Aquí `DROP TABLE IF EXISTS books;` delante.
- `--env-file=.env` falla si no existe el `.env`: copiarlo de `.env.example`. En el 05 se evitaba, aquí es necesario.
- Zod 4: `import * as z from 'zod'` y `result.error.issues` (como en las diapositivas).
- La parte de Render (despliegue) **no es obligatoria** para este ejercicio.
