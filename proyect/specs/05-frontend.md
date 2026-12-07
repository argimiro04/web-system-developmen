# 05 — Frontend (Vite + React)

Peso en la nota: frontend (2 puntos). Responsable: compañero. Esta spec es el contrato con el backend.

## Requisitos

### REQ-FE-01 [O] Vite + React y CSS
- Proyecto en `proyect/frontend/` creado con Vite (plantilla React). Estilos con CSS propio.
- La URL de la API se lee de `VITE_API_URL` (en `frontend/.env`, con un `frontend/.env.example`). Esta variable no es secreta: todo lo que empieza por `VITE_` acaba en el navegador, así que **nunca** se ponen claves ahí.

### REQ-FE-02 [O] Varias vistas con enrutado en el cliente
Con React Router: `/` (catálogo), `/catalogo/:categoria` (pestañas `videojuegos`, `consolas`, `componentes-pc`), `/productos/:id`, `/carrito`, `/pedidos` (protegida), `/admin` (protegida, solo admin), `/login`, `/register` y una página 404.

### REQ-FE-03 [O] Rutas protegidas
- Dado un usuario sin token (o con token caducado), cuando entra en `/pedidos` o `/admin`, entonces se le redirige a `/login`.
- Dado un `customer`, cuando entra en `/admin`, entonces se le redirige al catálogo (el backend responde `403` de todos modos).
- Dado un `401` de cualquier petición, entonces se borra el token y se redirige a `/login`.

### REQ-FE-04 [O] Login, registro y logout
- Login y registro con formularios que llaman a `POST /api/auth/login` y `POST /api/auth/register`.
- Logout: borra el token y los datos del usuario y vuelve a `/login`.

### REQ-FE-05 [O] Almacenamiento y uso del token
- El token se guarda en `localStorage` y se envía en `Authorization: Bearer <token>` desde un único módulo de cliente de API.
- 🔒 Nunca se pinta con `dangerouslySetInnerHTML` contenido que venga del usuario (con `localStorage`, un XSS permitiría robar el token).

### REQ-FE-06 [O] Validación en el cliente
- Mismas reglas que el backend (REQ-AUTH-02 para contraseñas y las de `POST /products` de [docs/api.md](../docs/api.md) para el formulario del panel de admin), con mensajes por campo antes de enviar.

### REQ-FE-07 [O] Panel de admin (CRUD)
- En `/admin`, lista, crea, edita y borra productos contra la API (con confirmación antes de borrar).

### REQ-FE-09 [O] Mocks para trabajar en paralelo
- Con `VITE_USE_MOCKS=true`, el cliente de API devuelve datos simulados con la forma exacta de las specs 04 y 06 (incluidos los errores).

### REQ-FE-08 [O] Estados de carga y errores
- Cada petición muestra un estado de carga y, si falla, el `error.message` del backend (formato REQ-API-04) o un mensaje genérico si no hay conexión.
