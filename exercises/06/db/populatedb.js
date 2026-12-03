#! /usr/bin/env node
// Script de seed (diapositiva "Populate the db via a script"): crea la tabla books y la llena.
// Se ejecuta con "npm run seed" (node --env-file=.env db/populatedb.js).
import pool from './pool.js';

// Aquí SÍ escribimos el SQL completo en un string, porque todos los valores son fijos y los
// escribimos nosotros: no viene nada del usuario, así que no hay riesgo de SQL injection.
// Con datos de una petición habría que usar siempre $1, $2... (ver models/bookModel.js).
//
// - DROP TABLE IF EXISTS: el seed se puede repetir (la diapositiva solo hace CREATE TABLE y la
//   segunda vez falla porque la tabla ya existe). Al recrearla, SERIAL vuelve a empezar en 1.
// - SERIAL: Postgres genera el id solo (1, 2, 3...); el cliente nunca lo elige.
// - NOT NULL: Postgres rechaza un libro sin título, autor o año aunque fallara la validación.
// - text y no varchar(255): un título largo no provoca un error de la BD (que sería un 500).
// - integer para year: el enunciado dice que year es un entero.
const SQL = `
DROP TABLE IF EXISTS books;

CREATE TABLE books (
  id     SERIAL PRIMARY KEY,
  title  text    NOT NULL,
  author text    NOT NULL,
  year   integer NOT NULL
);

INSERT INTO books (title, author, year)
VALUES
  ('Clean Code', 'Robert C. Martin', 2008),
  ('The Pragmatic Programmer', 'Andrew Hunt & David Thomas', 1999),
  ('Eloquent JavaScript', 'Marijn Haverbeke', 2011);
`;

async function main() {
  console.log('seeding...');
  try {
    await pool.query(SQL);
    console.log('done');
  } catch (error) {
    // Lo más habitual: el contenedor de Postgres está parado o el .env tiene otra contraseña.
    console.error('Seed failed:', error.message);
    console.error('¿Está arrancado Postgres (docker start books-db) y existe el .env?');
    process.exitCode = 1;
  } finally {
    // Cerramos el Pool: si no, sus conexiones siguen abiertas y el script no termina
    // hasta que caducan (la diapositiva no lo hace).
    await pool.end();
  }
}

main();
