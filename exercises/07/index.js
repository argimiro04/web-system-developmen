import express from 'express';
import authRouter from './routes/authRoutes.js';
import { requestLogger } from './middlewares/requestLoggerMiddleware.js';
import { unknownEndpoint } from './middlewares/unknownEndpointMiddleware.js';
import { errorHandler } from './middlewares/errorHandlerMiddleware.js';

// Sin SECRET no se pueden firmar ni verificar tokens: mejor fallar al arrancar,
// con un mensaje claro, que dar un 500 en la primera petición.
if (!process.env.SECRET) {
  console.error('Falta la variable SECRET. Copia .env.example a .env y ponle un valor.');
  process.exit(1);
}

const app = express();

app.use(express.json()); // parsea el body JSON → request.body
app.use(requestLogger);

// Rutas: POST /signup, POST /login, GET /profile
app.use('/', authRouter);

// Al final: si nadie ha respondido, la URL no existe
app.use(unknownEndpoint);
app.use(errorHandler);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
