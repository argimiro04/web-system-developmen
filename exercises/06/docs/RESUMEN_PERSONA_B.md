# Ejercicio 06 — Resumen de la Persona B (base de datos y modelo)

## 1. Qué se ha hecho

Los libros ya no viven en un array en memoria: se guardan en **PostgreSQL**, que corre en un contenedor de Docker.
He hecho la conexión con un `Pool` de `pg` que lee la configuración del `.env`, el script `npm run seed` que crea la
tabla `books` con tres libros, y el **modelo** (`models/bookModel.js`) con las cuatro consultas. Todas son
**parametrizadas** (`$1`, `$2`…), que es lo que protege la API contra **SQL injection**. También he actualizado la
página de bienvenida.

## 2. Archivos y funciones

| Archivo | Qué hace |
|---|---|
| `db/pool.js` | Crea el único `Pool` de la app con `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` y escucha su evento `error` |
| `db/populatedb.js` | Seed: borra y recrea la tabla `books` e inserta 3 libros; cierra el pool al acabar |
| `models/bookModel.js` | `getBooks`, `getBookById`, `createBook`, `deleteBook`: consultas SQL parametrizadas |
| `public/index.html`, `public/styles.css` | Página de bienvenida: forma del libro con `year`, PostgreSQL, errores nuevos, nota de SQL injection |

## 3. Explicación paso a paso

### Postgres en Docker

```bash
docker run --name books-db -e POSTGRES_PASSWORD=mysecretpassword -p 5432:5432 -d postgres
```

- `-e POSTGRES_PASSWORD=...`: variable de entorno que la imagen oficial usa para la contraseña del usuario `postgres`.
- `-p 5432:5432`: conecta el puerto 5432 de mi máquina con el 5432 del contenedor (`HOST:CONTENEDOR`).
- `-d` lo deja en segundo plano y `--name` le da un nombre para no tener que copiar el id.
- `docker exec -it books-db psql -U postgres postgres` abre la consola `psql` dentro del contenedor.

### `db/pool.js`

1. Crea un `new Pool({...})` con los datos de `process.env`. Los valores vienen del `.env`, que Node carga con
   `--env-file=.env` en los scripts de `package.json`. Por eso la contraseña no está en el código ni en GitHub.
2. Es un **Pool** y no un **Client**: un servidor web atiende muchas peticiones a la vez, y el Pool mantiene varias
   conexiones abiertas y las reutiliza. Un `Client` es una sola conexión que abres y cierras a mano (sirve para scripts).
3. `pool.on('error', ...)`: si Postgres se reinicia, cierra las conexiones inactivas del Pool y este emite un evento
   `error`. **Sin ese listener, Node tumba el servidor entero.** Lo comprobé parando la base de datos: el servidor se
   caía. Con el listener responde `500` mientras la BD está caída y se recupera solo cuando vuelve.

### `db/populatedb.js` (`npm run seed`)

1. Un string `SQL` con tres pasos: `DROP TABLE IF EXISTS books;` → `CREATE TABLE books (...)` → `INSERT` de 3 libros.
2. `main()` hace `await pool.query(SQL)` y, en el `finally`, `await pool.end()` para cerrar las conexiones.
   Sin `pool.end()` el script se quedaría colgado con las conexiones abiertas.
3. Si falla (Postgres apagado, contraseña mal), lo explica por consola y termina con código de error.
4. Aquí el SQL va escrito entero en un string **porque todos los valores son fijos**: no viene nada del usuario.

### `models/bookModel.js`

Cada función hace **una** consulta con `pool.query(texto, valores)`, devuelve datos (no responde HTTP) y, si la BD
falla, hace `console.error` y relanza el error. Express 5 lo lleva al `errorHandler`, que responde `500`.

| Función | Consulta | Devuelve |
|---|---|---|
| `getBooks()` | `SELECT id, title, author, year FROM books ORDER BY id` | `result.rows` |
| `getBookById(id)` | `SELECT ... WHERE id = $1`, `[id]` | `result.rows[0] \|\| null` |
| `createBook({ title, author, year })` | `INSERT ... VALUES ($1, $2, $3) RETURNING id, title, author, year` | `result.rows[0]` (el libro con su id) |
| `deleteBook(id)` | `DELETE FROM books WHERE id = $1`, `[id]` | `result.rowCount > 0` (`true`/`false`) |

## 4. Conceptos del Módulo 06 aplicados

| Diapositiva | Dónde |
|---|---|
| Postgres Docker image, `docker exec`, `psql`, `\d` | Arrancar la BD y la demo |
| Creating a table: `SERIAL`, `PRIMARY KEY`, `NOT NULL` | `CREATE TABLE books` en `populatedb.js` |
| Two Ways to Connect (Client vs Pool) | `db/pool.js` |
| Setting up the connection (`.env`, variables individuales) | `db/pool.js`, `.env.example` |
| Creating a model | `models/bookModel.js` |
| **Parametrization (SQL injection)** | Las 4 consultas de `bookModel.js` |
| Initializing the database / Populate the db via a script | `db/populatedb.js`, script `seed` |
| Protecting your secrets | `.env` en `.gitignore`, solo se sube `.env.example` |

## 5. Fragmentos clave

### Consulta parametrizada (la defensa contra SQL injection)

```js
const result = await pool.query(
  'INSERT INTO books (title, author, year) VALUES ($1, $2, $3) RETURNING id, title, author, year',
  [title, author, year]
);
```

El texto SQL y los valores viajan **por separado**. Postgres primero entiende la consulta y después mete los valores
en los huecos `$1`, `$2`, `$3`, **siempre como datos**. Da igual que el título contenga comillas, `;` o `DROP TABLE`:
nunca se ejecuta como SQL.

Lo que **no** hay que hacer (diapositiva "Parametrization"):

```js
pool.query("INSERT INTO books (title) VALUES ('" + title + "')");   // MAL
```

Con `title = "x'); DROP TABLE books; --"` quedaría `INSERT INTO books (title) VALUES ('x'); DROP TABLE books; --')`:
dos consultas, y la segunda borra la tabla. El `--` comenta el resto para que no dé error de sintaxis.

### `rowCount` en el borrado

```js
const result = await pool.query('DELETE FROM books WHERE id = $1', [id]);
return result.rowCount > 0;
```

Una sola consulta: si el libro existía se borra 1 fila (`true` → el controlador responde `204`); si no, 0 filas
(`false` → `404`). No hace falta un `SELECT` previo.

### El listener de errores del Pool

```js
pool.on('error', (error) => {
  console.error('Unexpected error on idle PostgreSQL client:', error.message);
});
```

## 6. Decisiones y por qué

- **Pool y no Client**: es un servidor web con peticiones concurrentes (diapositiva "Two Ways to Connect").
- **`RETURNING`**: el `INSERT` devuelve la fila creada con el `id` que ha generado `SERIAL`, sin un `SELECT` extra.
  La diapositiva "Creating a Note for a User" tiene un fallo (`RETURNING id` y luego usa otra variable); aquí se devuelven las 4 columnas.
- **`rowCount`** en vez de buscar antes de borrar: una consulta en vez de dos.
- **`DROP TABLE IF EXISTS`** en el seed: se puede ejecutar las veces que haga falta y los ids vuelven a empezar en 1.
  El seed de la diapositiva falla la segunda vez porque la tabla ya existe.
- **`pool.end()`** en el seed: sin él, el script no termina hasta que caducan las conexiones.
- **`text` y no `varchar(255)`**: un título de más de 255 caracteres provocaría un error de Postgres (un 500).
- **Columnas explícitas** en vez de `SELECT *`: se devuelve exactamente lo del contrato `{ id, title, author, year }`.
- **`--env-file` y no `dotenv`**: Node lo trae de serie y es lo que usa la diapositiva del seed. Una dependencia menos.
- **`.env.example`** en el repo: cada uno copia la plantilla a `.env`, que no se sube porque contiene la contraseña.
- **`pool.on('error')`**: no sale en las diapositivas, pero sin él la API se cae cuando la BD se reinicia (probado).
- **SQL injection y validación**: el modelo **no** valida; es trabajo de A con Zod. Pero Zod no basta contra la inyección,
  porque `x'); DROP TABLE books; --` es un string perfectamente válido. Lo que lo neutraliza es el `$1`.

## 7. Demo en vivo

1. `docker ps` → se ve el contenedor `books-db` en marcha con `0.0.0.0:5432->5432/tcp`.
2. `npm run seed` → `seeding...` / `done`.
3. `docker exec -it books-db psql -U postgres postgres`:
   - `\d books` → columnas, `nextval('books_id_seq')` en `id` (eso es el `SERIAL`).
   - `SELECT * FROM books;` → los 3 libros. `\q` para salir.
4. `npm run dev` y, en `requests/books.http`, lanzar el **ataque**:
   `POST /books` con `"title": "Robert'); DROP TABLE books; --"` → `201`, y el título se guarda tal cual.
5. `GET /books` → la tabla sigue ahí y el libro "raro" aparece como un libro más.
6. Mostrar en `models/bookModel.js` la línea del `INSERT` con `$1, $2, $3` y explicar por qué no se ha borrado nada.
7. (Opcional) Reiniciar el servidor y hacer `GET /books`: los datos siguen ahí, porque ya no están en memoria.

## 8. Preguntas probables del profesor

**¿Qué es SQL injection?**
Meter código SQL en un dato que la aplicación pega dentro de una consulta. Si se concatena el texto del usuario, el
usuario puede cerrar la comilla y añadir sus propias órdenes, por ejemplo `DROP TABLE` o `OR 1=1` para saltarse un filtro.

**¿Cómo la evita `pg`?**
Con consultas parametrizadas: el SQL lleva `$1`, `$2`… y los valores van en un array aparte. Postgres recibe la
consulta y los datos por separado y nunca interpreta los datos como código.

**¿Y si validamos con Zod ya no hace falta?**
Sí hace falta. Zod comprueba la **forma** (string no vacío, entero…), pero un string con comillas y `DROP TABLE` es un
string válido. La validación es una capa extra; la protección de verdad son los parámetros.

**¿Por qué un Pool y no un Client?**
Un Client es una sola conexión que abres y cierras tú: vale para un script. Un servidor recibe muchas peticiones a la
vez, y el Pool mantiene varias conexiones abiertas y las reparte, que es más rápido que abrir una por petición.

**¿Qué hace `SERIAL`? ¿Y `RETURNING`?**
`SERIAL` es un entero que Postgres rellena solo con una secuencia (`books_id_seq`): 1, 2, 3… `RETURNING` hace que el
`INSERT` devuelva la fila insertada, así sabemos el `id` generado sin otra consulta.

**¿Qué pasa con los datos si borro el contenedor?**
Se pierden: los datos viven dentro del contenedor (diapositiva "Initializing the database"). Para conservarlos habría
que usar un volumen de Docker. Si se pierden, `npm run seed` vuelve a crear la tabla con los datos iniciales.

**¿Por qué no se sube el `.env`?**
Tiene la contraseña de la base de datos. Está en `.gitignore` y se sube `.env.example` como plantilla sin secretos.

**¿Por qué no se puede parametrizar el nombre de una tabla o una columna?**
Los `$1` solo sirven para **valores**. Postgres tiene que conocer las tablas y columnas para entender la consulta antes
de recibir los datos. Por eso los nombres de columnas nunca deben salir de la petición (nada de `ORDER BY ${request.query.sort}`).
