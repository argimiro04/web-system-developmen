// Modelo de libros (diapositiva "Creating a model"): aquí están TODAS las consultas SQL.
// Sustituye al db.js del ejercicio 05: el controlador sigue llamando a funciones async,
// pero ahora los datos viven en PostgreSQL y sobreviven a reiniciar el servidor.
//
// El modelo no valida (los datos llegan ya validados con Zod desde el controlador)
// y no sabe nada de HTTP (no conoce request ni response).
//
// SQL INJECTION — regla de este archivo:
// ningún valor se pega dentro del texto SQL (ni con + ni con `${...}`). Siempre se escribe
// $1, $2... en la consulta y los valores van aparte, en un array, como segundo argumento de
// pool.query (diapositiva "Parametrization"). pg envía el SQL y los valores por separado y
// Postgres trata $1 siempre como un DATO, nunca como código, contenga lo que contenga.
import pool from '../db/pool.js';

async function getBooks() {
  try {
    // Sin datos del usuario: no hace falta ningún parámetro.
    // Columnas explícitas (las del contrato) en vez de SELECT *.
    // ORDER BY id: sin él, Postgres no garantiza ningún orden concreto.
    const result = await pool.query('SELECT id, title, author, year FROM books ORDER BY id');
    return result.rows;
  } catch (error) {
    console.error('Database error:', error.message);
    throw new Error(`Database error: ${error.message}`, { cause: error });
  }
}

// id: número ya validado por el controlador.
// Devuelve el libro o null si no existe (el controlador responde entonces 404).
async function getBookById(id) {
  try {
    // $1 = id. Aunque alguien mandara "1 OR 1=1", nunca formaría parte del SQL.
    const result = await pool.query('SELECT id, title, author, year FROM books WHERE id = $1', [id]);
    return result.rows[0] || null;
  } catch (error) {
    console.error('Database error:', error.message);
    throw new Error(`Database error: ${error.message}`, { cause: error });
  }
}

// Recibe title, author y year ya validados por Zod.
// Devuelve el libro creado, con el id que ha generado Postgres (SERIAL).
async function createBook({ title, author, year }) {
  try {
    // Los tres valores vienen del body de la petición → los tres van como parámetros.
    // Un título como  Robert'); DROP TABLE books; --  se guarda tal cual, como texto.
    // RETURNING: Postgres nos devuelve la fila insertada (con su id) en la misma consulta,
    // sin tener que hacer un SELECT después.
    const result = await pool.query(
      'INSERT INTO books (title, author, year) VALUES ($1, $2, $3) RETURNING id, title, author, year',
      [title, author, year]
    );
    return result.rows[0];
  } catch (error) {
    console.error('Database error:', error.message);
    throw new Error(`Database error: ${error.message}`, { cause: error });
  }
}

// Devuelve true si existía y se ha borrado, false si no existía
// (el controlador responde 204 o 404 según el resultado).
async function deleteBook(id) {
  try {
    const result = await pool.query('DELETE FROM books WHERE id = $1', [id]);
    // rowCount = número de filas borradas: 1 si existía, 0 si no.
    // Así basta una sola consulta, sin un SELECT previo para comprobar si existe.
    return result.rowCount > 0;
  } catch (error) {
    console.error('Database error:', error.message);
    throw new Error(`Database error: ${error.message}`, { cause: error });
  }
}

export default { getBooks, getBookById, createBook, deleteBook };
