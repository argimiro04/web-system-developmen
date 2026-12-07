# 05 — Frontend (Vite + React)

Peso en la nota: frontend (2 puntos). Responsable: compañero. Esta spec es el contrato con el backend.

## Requisitos

### REQ-FE-01 [O] Vite + React y CSS
- Proyecto en `proyect/frontend/` creado con Vite (plantilla React). Estilos con CSS propio.
- La URL de la API se lee de `VITE_API_URL` (en `frontend/.env`, con un `frontend/.env.example`). Esta variable no es secreta: todo lo que empieza por `VITE_` acaba en el navegador, así que **nunca** se ponen claves ahí.

### REQ-FE-02 [O] Varias vistas con enrutado en el cliente
Mínimo: `/login`, `/register`, `/dashboard` (CRUD) y una página 404. Con React Router.

### REQ-FE-03 [O] Rutas protegidas
- Dado un usuario sin token (o con token caducado), cuando entra en `/dashboard`, entonces se le redirige a `/login`.
- Dado un `401` de cualquier petición, entonces se borra el token y se redirige a `/login`.

### REQ-FE-04 [O] Login, registro y logout
- Login y registro con formularios que llaman a `POST /api/auth/login` y `POST /api/auth/register`.
- Logout: borra el token y los datos del usuario y vuelve a `/login`.

### REQ-FE-05 [O] Almacenamiento y uso del token
- El token se guarda en `localStorage` (o `sessionStorage`) y se envía en `Authorization: Bearer <token>` desde un único módulo de cliente de API.
- 🔒 Nunca se pinta con `dangerouslySetInnerHTML` contenido que venga del usuario (con `localStorage`, un XSS permitiría robar el token).

### REQ-FE-06 [O] Validación en el cliente
- Mismas reglas que el backend (REQ-AUTH-02 para contraseñas y las de 04-entidad para el formulario CRUD), con mensajes por campo antes de enviar.

### REQ-FE-07 [O] Dashboard CRUD
- Lista, crea, edita y borra items de la entidad principal contra la API (con confirmación antes de borrar).

### REQ-FE-08 [O] Estados de carga y errores
- Cada petición muestra un estado de carga y, si falla, el `error.message` del backend (formato REQ-API-04) o un mensaje genérico si no hay conexión.
