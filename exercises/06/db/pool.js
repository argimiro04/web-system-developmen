// Conexión a PostgreSQL (diapositiva "Setting up the connection").
// Usamos un Pool y no un Client (diapositiva "Two Ways to Connect"): un servidor web recibe
// muchas peticiones a la vez y el Pool reutiliza varias conexiones abiertas en vez de abrir
// y cerrar una por consulta.
// Los datos de conexión NO están escritos aquí: salen de las variables de entorno del .env,
// que Node carga con --env-file (scripts de package.json). Así la contraseña no acaba en GitHub.
import { Pool } from 'pg';

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

// Un único Pool para toda la aplicación: el modelo y el seed importan este mismo objeto.
export default pool;
