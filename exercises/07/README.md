# Ejercicio 07 — Autenticación basada en tokens (bcrypt + JWT)

API Express con registro, login y una ruta protegida. Los usuarios se guardan **en memoria**
(se pierden al reiniciar el servidor), con la forma `{ id, username, passwordHash }`.

## Arrancar

```bash
cd exercises/07
nvm use                      # Node 24 (.nvmrc)
cp .env.example .env         # y cambiar SECRET por un valor largo y aleatorio
npm install
npm run dev                  # http://localhost:3000
npm run lint
```

El `.env` no se sube a GitHub. Si falta `SECRET`, el servidor no arranca y lo explica.

## Endpoints

| Endpoint | Éxito | Errores |
|---|---|---|
| `POST /signup` `{ username, password }` | `201` `{ id, username }` | `400` body no válido · `409` username ya existe |
| `POST /login` `{ username, password }` | `200` `{ token, username }` | `401` usuario inexistente o contraseña incorrecta |
| `GET /profile` `Authorization: Bearer <token>` | `200` `{ id, username }` del dueño del token | `401` token ausente o no válido |

Todos los errores son JSON `{ "error": "..." }`. Rutas desconocidas → `404`; JSON mal formado → `400`.

## Probar con curl

```bash
curl -i -X POST localhost:3000/signup -H 'Content-Type: application/json' \
  -d '{"username":"alice","password":"password123"}'

TOKEN=$(curl -s -X POST localhost:3000/login -H 'Content-Type: application/json' \
  -d '{"username":"alice","password":"password123"}' | node -pe 'JSON.parse(require("fs").readFileSync(0)).token')

curl -i localhost:3000/profile -H "Authorization: Bearer $TOKEN"
```

También hay peticiones listas en `requests/auth.http` (REST Client de VS Code).

## Estructura

```
index.js                       arranque y orden de middlewares
routes/authRoutes.js           POST /signup, POST /login, GET /profile
controllers/authController.js  signUp, login, getProfile
middlewares/authMiddleware.js  requireAuth: lee el Bearer y hace jwt.verify
models/userModel.js            usuarios en memoria
schemas/userSchema.js          esquema Zod del registro
```

## Requisitos del enunciado → dónde se cumplen

- **Zod** (`username` ≥ 3, `password` ≥ 8): `schemas/userSchema.js`, usado con `safeParse` en `signUp`.
- **Solo el hash de bcrypt, nunca la contraseña** (ni en respuestas): `bcrypt.hash` en `signUp`; las respuestas solo llevan `id` y `username`.
- **JWT firmado con `SECRET` del `.env`**, con `id` y `username`, caduca en 1 h y va en el JSON (no en cookie): `login`.
- **Middleware propio para `/profile`** con `jwt.verify`: `middlewares/authMiddleware.js`. Token modificado, sin firmar, firmado con otra clave o caducado → `401`, nunca `500`.

## Decisiones de seguridad

- `jwt.verify` con `algorithms: ['HS256']`: rechaza tokens `alg: "none"` (el caso de la diapositiva de Microsoft Titan).
- Mismo mensaje `401` para "usuario inexistente" y "contraseña incorrecta", y se compara contra un hash falso cuando el usuario no existe para que el tiempo de respuesta no delate qué usuarios existen.
- El logger no imprime el body (llevaría contraseñas).
- `password` máximo 72 caracteres: bcrypt ignora lo que pasa de 72 bytes.
- La unicidad del username se comprueba de forma síncrona junto con la inserción, así dos registros simultáneos no pueden duplicarlo.
- Como los usuarios están en memoria, un token válido de antes de un reinicio da `401` (el usuario ya no existe).
