# 02 — Backend (Node.js + Express)

Peso en la nota: backend (2 puntos).

## Requisitos

### REQ-API-01 [O] Servidor Express y API REST
- Express 5, módulos ES, arranque con `node --env-file=.env`.
- Todas las rutas bajo `/api`. Recursos en plural y métodos HTTP correctos: `GET` leer, `POST` crear (`201`), `PUT` actualizar (`200`), `DELETE` borrar (`204`).
- Mínimo 5 endpoints entre autenticación y CRUD (el mapa de la arquitectura tiene 13).

### REQ-API-02 [O] Middleware de logging
- Cada petición registra: método, ruta, código de estado y duración en ms.
- 🔒 Nunca registra el body, la cabecera `Authorization` ni contraseñas.
- En `NODE_ENV=test` no ensucia la salida de los tests.

### REQ-API-03 [O] CORS
- Solo se permite el origen de `CORS_ORIGIN` (por ejemplo, `http://localhost:5173`). Nunca `*`.
- Métodos permitidos: `GET`, `POST`, `PUT` y `DELETE`. Cabeceras permitidas: `Content-Type` y `Authorization`.
- Dada una petición con otro `Origin`, entonces la respuesta no incluye `Access-Control-Allow-Origin` con ese origen.

### REQ-API-04 [O] Middleware de errores y formato común
Todas las respuestas de error usan:
```json
{ "error": { "message": "texto legible", "details": [ { "field": "email", "message": "..." } ] } }
```
(`details` solo en errores de validación y en los errores de pedidos descritos en [docs/api.md](../docs/api.md)).

Códigos de error habituales: `400` validación · `401` sin token o token inválido · `403` sin permiso (rol) · `404` no existe o no es tuyo · `409` conflicto (email repetido, sin stock, producto con ventas) · `413` body demasiado grande · `500` error interno.
- Dado un error no controlado, entonces `500` con `"Error interno del servidor"`; el detalle va al log del servidor, nunca a la respuesta.
- Dada una ruta inexistente, entonces `404` con el formato común.
- Dado un JSON mal formado en el body, entonces `400` (no `500`).
- 🔒 Nunca se devuelven stack traces ni textos de error de PostgreSQL.

### REQ-API-05 [O] Validación de entrada
- Todo body, parámetro de ruta y query se valida con Zod antes de llegar al controlador.
- Los campos desconocidos se descartan (no se permite asignación masiva de `id`, `user_id`, `created_at`...).
- Los ids de ruta deben ser enteros positivos; si no, `400`.
- Límite de tamaño del body: 10 kB (`413` si se supera).

### REQ-API-06 [R] Endurecimiento básico
- Sin la cabecera `X-Powered-By`.
- El proceso no se cae si PostgreSQL se reinicia (se escucha el evento `error` del pool, como en el ejercicio 06).

### REQ-API-07 [R] Health check
- `GET /api/health` → `200 { "status": "ok" }` sin autenticación y sin revelar versiones.
