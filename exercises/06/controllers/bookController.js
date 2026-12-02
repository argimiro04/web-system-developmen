// Controlador: la capa HTTP. Recibe la petición, valida con Zod, pide los datos al modelo
// y decide qué código de estado y qué JSON responder.
// Nunca toca la base de datos directamente: todo pasa por bookModel (diapositiva "Creating a model").
// No hay try/catch: Express 5 pasa al errorHandler los errores de las funciones async
// (por ejemplo, si Postgres está apagado) y este responde un 500 genérico.
import bookModel from '../models/bookModel.js';
import { bookSchema, idSchema } from '../db/bookSchema.js';

// GET /books → 200 + array de libros
export async function getBooks(request, response) {
  const books = await bookModel.getBooks();
  response.json(books);
}

// POST /books → 201 + libro creado | 400 si el body no es un libro válido
export async function createBook(request, response) {
  // safeParse no lanza excepción: devuelve { success, data } o { success, error }
  // (patrón de la diapositiva "Validating a Note").
  // Sin Content-Type, request.body es undefined en Express 5 → safeParse falla → 400, no 500.
  const result = bookSchema.safeParse(request.body);
  if (result.error) {
    // return ANTES de llamar al modelo: si la validación falla no se inserta nada.
    return response.status(400).json({ error: 'invalid book', issues: result.error.issues });
  }

  // result.data y NUNCA request.body: ya viene limpio (con trim y sin claves extra como id o price).
  const book = await bookModel.createBook(result.data);
  response.status(201).json(book);
}

// GET /books/:id → 200 + libro | 400 si el id está mal formado | 404 si no existe
export async function getBookById(request, response) {
  // Validamos el id antes de ir a la BD: si "abc" llegara a Postgres como valor de una
  // columna integer, lanzaría "invalid input syntax for type integer" → 500.
  const idResult = idSchema.safeParse(request.params.id);
  if (idResult.error) {
    // 400 y no 404: el problema no es que el libro no exista, es que la petición está mal hecha.
    return response.status(400).json({ error: 'malformed id' });
  }

  const book = await bookModel.getBookById(idResult.data); // idResult.data ya es un number
  if (!book) {
    return response.status(404).json({ error: 'book not found' });
  }
  response.json(book);
}

// DELETE /books/:id → 204 sin cuerpo | 400 si el id está mal formado | 404 si no existe
export async function deleteBook(request, response) {
  const idResult = idSchema.safeParse(request.params.id);
  if (idResult.error) {
    return response.status(400).json({ error: 'malformed id' });
  }

  // El modelo devuelve true si ha borrado una fila y false si no existía ese id.
  const deleted = await bookModel.deleteBook(idResult.data);
  if (!deleted) {
    return response.status(404).json({ error: 'book not found' });
  }
  // 204 No Content: .end() envía la respuesta sin cuerpo.
  response.status(204).end();
}
