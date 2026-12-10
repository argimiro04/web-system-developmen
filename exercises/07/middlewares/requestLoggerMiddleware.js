// Middleware propio: muestra en consola qué petición ha llegado.
// OJO: a diferencia del ejercicio 06 NO imprime request.body, porque aquí el body
// de /signup y /login contiene contraseñas en claro y no deben acabar en los logs.
export const requestLogger = (request, response, next) => {
  console.log(`${request.method} ${request.path}`);
  next(); // pasa el control al siguiente middleware
};
