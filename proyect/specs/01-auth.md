# 01 — Autenticación

Peso en la nota: autenticación (1 punto). 🔒 Toda esta spec es sensible: revisar a mano su implementación.

## Endpoints

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| POST | `/api/auth/register` | No | Crea un usuario |
| POST | `/api/auth/login` | No | Devuelve un JWT |
| GET | `/api/auth/me` | Sí | Devuelve el usuario del token (`{ user: { id, name, email, role } }`) |

El logout es en el cliente (borrar el token): con JWT sin estado no hace falta endpoint. Ver REQ-FE-04.

## Requisitos

### REQ-AUTH-01 [O] Registro
Body: `{ "name": string, "email": string, "password": string }`.
- Dados datos válidos, cuando se registra, entonces responde `201` con `{ user: { id, name, email, role } }` y **nunca** devuelve la contraseña ni su hash.
- 🔒 El usuario se crea siempre con `role: 'customer'`; si el body trae `role`, se ignora.
- Dado un email ya registrado (sin distinguir mayúsculas), entonces responde `409`.
- Dados datos inválidos, entonces responde `400` con el detalle por campo (ver REQ-API-04).
- El email se guarda normalizado (`trim` + minúsculas).

### REQ-AUTH-02 [O] Requisitos de contraseña
- Mínimo 8 caracteres y máximo 72 (límite de bcrypt), con al menos una mayúscula, una minúscula y un número.
- Dada una contraseña que no cumple, entonces `400` con un mensaje que dice qué regla falla.
- La misma regla se valida en el frontend (REQ-FE-06) y en el backend (la del backend es la que manda).

### REQ-AUTH-03 [O] Almacenamiento seguro de contraseñas
- Se guarda solo el hash con un algoritmo lento y con sal (bcrypt, coste ≥ 10).
- Dada la tabla `users`, entonces ninguna columna contiene la contraseña en claro.

### REQ-AUTH-04 [O] Login
Body: `{ "email": string, "password": string }`.
- Dadas credenciales correctas, entonces `200` con `{ token, user: { id, name, email, role } }`.
- Dado un email inexistente **o** una contraseña incorrecta, entonces `401` con **el mismo mensaje** (`"Credenciales inválidas"`), para no revelar qué emails existen.

### REQ-AUTH-05 [O] JWT
- Firmado con HS256 y el secreto de `JWT_SECRET` (mínimo 32 caracteres; el servidor no arranca si es más corto).
- Payload: solo `{ sub: <user id> }`. Sin datos sensibles y **sin el rol** (el rol se lee de la base de datos en cada petición).
- Caduca según `JWT_EXPIRES_IN` (por defecto `1h`).
- La verificación fija el algoritmo (`algorithms: ['HS256']`): se rechaza `alg: none` y cualquier otro.

### REQ-AUTH-06 [O] Rutas protegidas
El cliente envía `Authorization: Bearer <token>`.
- Dada una petición sin cabecera, con formato incorrecto, con token caducado, con firma inválida o manipulada, entonces `401` y no se ejecuta el controlador.
- Dado un token válido de un usuario que ya no existe, entonces `401`.
- Dado un token válido, entonces `requireAuth` carga el usuario de la base de datos y el controlador recibe `req.user = { id, role }`: el id **sale del token, nunca del body ni de la URL**, y el rol, de la base de datos.

### REQ-AUTH-07 [O] Errores de autenticación
- Los fallos de auth devuelven el formato común de error (REQ-API-04) sin stack traces ni detalles internos (por ejemplo, no se dice "jwt expired" frente a "invalid signature" de forma que facilite ataques; basta `"Token inválido o caducado"`).

### REQ-AUTH-09 [O] Autorización por rol
Roles: `customer` (por defecto) y `admin`.
- Dada una ruta de admin, cuando la petición no trae token o el token es inválido, entonces `401`.
- Dado un token válido de un `customer` en una ruta de admin, entonces `403` y el controlador no se ejecuta.
- 🔒 No existe ningún endpoint para cambiar de rol. El admin solo se crea con `npm run seed` (REQ-DB-04).

### REQ-AUTH-08 [X] Limitar intentos de login
- Dados más de 5 intentos fallidos desde la misma IP en 15 minutos, entonces `429`.
