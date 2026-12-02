# Resumen Persona A — Validación con Zod y controlador

## 1. Qué se ha hecho

He hecho la **capa HTTP** de la API de libros: lo que entra y lo que se responde. Con **Zod** se valida el body de
`POST /books` y el `:id` de la URL **antes** de tocar la base de datos. El controlador elige el código de estado (`200`,
`201`, `204`, `400` o `404`) y llama a `bookModel`, la capa de datos de la Persona B. El objetivo principal es que
**ninguna entrada mala produzca un 500**. También he escrito `requests/books.http`, con todos los casos de prueba y las
pruebas de SQL injection.

## 2. Archivos y funciones de los que soy responsable

| Archivo | Qué contiene |
|---|---|
| `db/bookSchema.js` | `bookSchema` (body de `POST`) e `idSchema` (`:id` de la URL) |
| `controllers/bookController.js` | `getBooks`, `createBook`, `getBookById`, `deleteBook` |
| `requests/books.http` | Peticiones de prueba de todos los casos, con el resultado esperado |
| `docs/RESUMEN_PERSONA_A.md` | Este documento |

## 3. Explicación paso a paso

### `bookSchema`
- `title` y `author`: `z.string().trim().min(1, ...)`. Primero se quitan los espacios y después se exige que quede al
  menos 1 carácter. Así `"   "` cuenta como vacío.
- `year`: `z.number().int().min(-3000).max(añoActual)`. Tiene que ser un número entero (`"1965"` como string no vale)
  y estar dentro de un rango que quepa en un `integer` de Postgres.
- `z.object` **descarta** las claves que no están en el esquema: si el cliente manda `id` o `price`, desaparecen.

### `idSchema`
- `z.coerce.number().int().positive().max(2147483647)`.
- `request.params.id` siempre llega como **string**, por eso aquí sí se usa `z.coerce`: convierte `"3"` en `3`.
- `"abc"` y `"1 OR 1=1"` se convierten en `NaN`, que no es válido. `"1.5"` no es entero. `"0"` y `"-1"` no son positivos.
  `"99999999999"` supera el máximo de `SERIAL`.

### `getBooks`
1. Pide los libros al modelo (`await bookModel.getBooks()`).
2. Responde `200` con el array.

### `createBook`
1. `bookSchema.safeParse(request.body)`.
2. Si hay error → `return response.status(400).json({ error: 'invalid book', issues })`. El `return` va **antes** de
   llamar al modelo, así que **no se inserta nada**.
3. Si es válido → `bookModel.createBook(result.data)`, pasando los datos limpios y no `request.body`.
4. Responde `201` con el libro creado, que ya trae el `id` generado por Postgres.

### `getBookById`
1. `idSchema.safeParse(request.params.id)`. Si falla → `400 malformed id`.
2. `bookModel.getBookById(id)`. Si devuelve `null` → `404 book not found`.
3. Si no → `200` con el libro.

### `deleteBook`
1. Valida el id igual que `getBookById` → `400 malformed id` si falla.
2. `bookModel.deleteBook(id)` devuelve `true` si borró y `false` si no existía.
3. `false` → `404 book not found`. `true` → `204` sin cuerpo (`response.status(204).end()`).

## 4. Conceptos del Módulo 06 aplicados

| Concepto (diapositiva) | Dónde |
|---|---|
| Data validation / Why validate | Se valida todo lo que entra antes de usarlo |
| Zod: `z.object`, `z.string`, `z.number`, `z.coerce` | `db/bookSchema.js` |
| `safeParse` (no lanza excepción) | Las cuatro funciones del controlador que reciben datos |
| Validating a Note (`400` con `issues`) | `createBook` |
| Creating a model (el controlador no toca la BD) | El controlador solo llama a `bookModel` |
| Parametrization (SQL injection) | Lo pruebo en el bloque final de `requests/books.http` |
| (del 05) códigos de estado, `return` tras responder, errores en JSON | Todo el controlador |

## 5. Fragmentos clave

**Validar el body y pasar los datos limpios**
```js
const result = bookSchema.safeParse(request.body);
if (result.error) {
  return response.status(400).json({ error: 'invalid book', issues: result.error.issues });
}
const book = await bookModel.createBook(result.data);   // result.data, nunca request.body
response.status(201).json(book);
```
Si el body no es válido, la función termina en el `return` y la base de datos ni se entera. `result.data` ya viene sin
espacios sobrantes y sin claves extra.

**Validar el id antes de ir a Postgres**
```js
export const idSchema = z.coerce.number().int().positive().max(2147483647);
```
Sin esta línea, `GET /books/abc` llegaría a Postgres como valor de una columna `integer`. Postgres lanzaría
`invalid input syntax for type integer` y responderíamos un **500**, que el enunciado prohíbe.

**`year` acotado**
```js
year: z.number().int().min(-3000).max(new Date().getFullYear())
```
Un `year` de `10000000000` es entero, pero no cabe en un `integer` de Postgres. Sin `max()` volvería a ser un 500.

## 6. Decisiones y por qué

- **Por qué validar el id con Zod**: para evitar el 500 de Postgres con ids como `abc` o enteros enormes. Además
  `1 OR 1=1` se corta aquí y no llega nunca a la consulta.
- **Por qué `result.data` y no `request.body`**: `result.data` es lo que Zod ha comprobado, con `trim` aplicado y sin
  claves extra. Si pasáramos `request.body`, un `id` o un `price` enviados por el cliente podrían llegar al modelo.
- **Por qué `year` acotado**: por el límite del `integer` de Postgres. Además, un libro del año 3000 no tiene sentido.
- **Por qué `z.number()` y no `z.coerce.number()` en el body**: el enunciado pide `year` entero, y `"1965"` es un string.
  En el id sí uso `coerce`, porque los parámetros de la URL siempre son strings.
- **Por qué `400 malformed id` y no `404`**: `abc` no es un id que no exista, es una petición mal hecha. El `404` se
  reserva para ids válidos que no están en la tabla.
- **Por qué no hay `try/catch` en el controlador**: Express 5 manda al `errorHandler` los errores de las funciones
  `async`. Si la BD falla, el cliente recibe `500 internal server error` sin detalles internos.

## 7. Demo en vivo

1. `docker start books-db`, `npm run seed`, `npm run dev`.
2. Abrir `requests/books.http` en VS Code y ejecutar en orden:
   - `GET /books` → los 3 libros. `GET /books/1` → Clean Code.
   - `GET /books/abc` → `400 malformed id`. Enseñar en la consola que no hay ningún error de Postgres.
   - `POST` sin `title` → `400` con `issues`. Enseñar el mensaje `Title is required`.
   - `POST` con `"year": "1965"` → `400`. `POST` válido → `201` con `id` numérico.
   - `POST` con `id` y `price` → se ignoran.
   - `DELETE /books/2` → `204`. Otra vez → `404`.
   - Bloque de SQL injection: el título `Robert'); DROP TABLE books; --` se guarda tal cual y `GET /books` sigue
     funcionando. `GET /books/1%20OR%201=1` → `400`.

## 8. Preguntas probables del profesor

**¿Qué diferencia hay entre `parse` y `safeParse`?**
`parse` lanza una excepción si los datos no son válidos. `safeParse` no lanza: devuelve un objeto con `success` y `data`,
o con `error`. Con `safeParse` decidimos nosotros la respuesta (`400`) sin necesitar `try/catch`.

**¿Qué pasa con los campos que no están en el esquema?**
`z.object` los descarta: no aparecen en `result.data`. Por eso un `id` o un `price` enviados por el cliente se ignoran.

**¿Validar con Zod evita la SQL injection?**
No del todo. `Robert'); DROP TABLE books; --` es un string válido y Zod lo deja pasar. Lo que lo vuelve inofensivo son
las consultas parametrizadas (`$1`) del modelo. Zod es una defensa adicional: por ejemplo, impide que `1 OR 1=1` llegue
como id.

**¿Qué es `z.coerce`?**
Convierte el valor al tipo indicado antes de validarlo (`Number("3")` → `3`). Lo uso para el id de la URL, que siempre es
string. No lo uso en el body, porque ahí `"1965"` debe ser un error.

**¿Por qué `/books/abc` da 400 y no 500?**
Porque el id se valida antes de llegar a la base de datos. Sin esa validación, Postgres rechazaría `'abc'` para una
columna `integer` y el error acabaría en un 500.

**¿Qué responde un `POST` sin `Content-Type`?**
`400`. Express 5 deja `request.body` como `undefined`, `safeParse(undefined)` falla y respondemos `invalid book`, sin
llegar a un 500.
