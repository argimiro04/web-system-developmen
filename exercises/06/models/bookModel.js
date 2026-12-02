// TODO Persona B: consultas parametrizadas (CLAUDE.md, secciones 3.3 y 9)
// eslint-disable-next-line no-unused-vars
import pool from '../db/pool.js';

async function getBooks() {
  return [];
}

// eslint-disable-next-line no-unused-vars
async function getBookById(id) {
  return null;
}

async function createBook({ title, author, year }) {
  return { id: 0, title, author, year };
}

// eslint-disable-next-line no-unused-vars
async function deleteBook(id) {
  return false;
}

export default { getBooks, getBookById, createBook, deleteBook };
