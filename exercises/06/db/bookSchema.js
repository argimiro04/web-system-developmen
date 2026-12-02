// Esquemas de validación con Zod (diapositivas "Data validation", "Zod" y "Validating a Note").
// Validamos ANTES de tocar la base de datos: si los datos son malos respondemos 400
// y la consulta ni se ejecuta, así una entrada mala nunca acaba en un error 500 de Postgres.
import * as z from 'zod';

// Forma de un libro que manda el cliente en POST /books.
// No lleva "id": lo genera Postgres (SERIAL). z.object descarta las claves que no están aquí,
// así que si el cliente manda "id" o "price" desaparecen de result.data.
export const bookSchema = z.object({
  // trim() antes de min(1): un título hecho solo de espacios ("   ") cuenta como vacío.
  title: z.string().trim().min(1, 'Title is required'),
  author: z.string().trim().min(1, 'Author is required'),
  // z.number() y NO z.coerce.number(): el enunciado pide un entero, así que "1965" (string) es un 400.
  // El rango no es capricho: sin max(), un year como 10000000000 pasa int() pero no cabe
  // en una columna integer de Postgres → error de la BD → 500.
  year: z
    .number()
    .int('Year must be an integer')
    .min(-3000, 'Year is too old')
    .max(new Date().getFullYear(), 'Year cannot be in the future'),
});

// Id que llega en la URL (/books/:id). request.params.id SIEMPRE es un string,
// por eso aquí sí usamos z.coerce: convierte "3" en 3 antes de comprobarlo.
// "abc", "1 OR 1=1" → NaN (no válido); "1.5" → no es int; "0" y "-1" → no son positivos.
// 2147483647 es el máximo de un integer/SERIAL en Postgres: un id mayor haría fallar la consulta (500).
export const idSchema = z.coerce.number().int().positive().max(2147483647);
