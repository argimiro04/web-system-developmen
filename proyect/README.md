# GameList: tu lista de videojuegos

Aplicación web full-stack para llevar tu lista personal de videojuegos: los que tienes pendientes, a los que estás jugando y los que ya has terminado.

Proyecto final de Web System Development (Universidad Loyola), de Argimiro Mateo Fernández (backend y base de datos) y Alfredo Rodríguez Roa (frontend).

## Funcionalidades

- Registro, inicio y cierre de sesión con JWT.
- Contraseñas seguras: de 8 a 72 caracteres, con al menos una mayúscula, una minúscula y un número. Se guardan cifradas con scrypt.
- CRUD completo de tu lista de juegos (título, plataforma y estado).
- Cada usuario solo ve y modifica sus propios juegos.
- Validación en el cliente y en el servidor, y estados de carga y error en la interfaz.

## Tecnologías

| Capa | Tecnología |
|---|---|
| Frontend | Vite + React, React Router y CSS |
| Backend | Node.js 24 + Express 5, `cors` y `jsonwebtoken` |
| Base de datos | SQLite (el módulo `node:sqlite` que ya trae Node, sin instalar nada) |

## Instalación local

Requisitos: **Node.js 24** o superior. No hace falta instalar ninguna base de datos: SQLite crea un archivo local.

### Backend

```bash
cd proyect/backend
npm install
cp .env.example .env      # en Windows: copy .env.example .env
# Edita .env y pon un JWT_SECRET propio, de al menos 32 caracteres
npm run dev               # API en http://localhost:3000
```

Al arrancar, el backend crea el archivo de la base de datos y sus tablas a partir de `schema.sql`.
En `backend/requests.http` hay peticiones de ejemplo para probar la API (con la extensión REST Client de VS Code).

### Frontend

```bash
cd proyect/frontend
npm install
cp .env.example .env      # en Windows: copy .env.example .env
npm run dev               # app en http://localhost:5173
```

Con el backend y el frontend arrancados, abre http://localhost:5173, crea una cuenta en **Registro**, inicia sesión y añade tus juegos.

Otros comandos del frontend: `npm run build` (versión de producción en `dist/`) y `npm run lint` (revisión del código con ESLint).

### Páginas del frontend

| Ruta | Página |
|---|---|
| `/login` | Inicio de sesión |
| `/register` | Registro |
| `/` | Mi lista de juegos (protegida: sin sesión redirige a `/login`) |
| cualquier otra | Página no encontrada |

## Estructura

```
proyect/
├── backend/
│   ├── index.js        # servidor Express: middlewares, rutas de juegos y manejo de errores
│   ├── auth.js         # registro, login y middleware JWT
│   ├── db.js           # conexión a SQLite y creación de tablas
│   ├── schema.sql      # esquema de la base de datos
│   └── requests.http   # peticiones de ejemplo
└── frontend/src/
    ├── main.jsx        # rutas (React Router)
    ├── api.js          # llamadas a la API, token y validación
    ├── Login.jsx, Register.jsx
    ├── Games.jsx       # CRUD de juegos
    └── App.css
```

## Pruebas

En [`backend/requests.http`](backend/requests.http) hay peticiones para probar todos los endpoints y los casos de error (sin token, acceso a juegos de otro usuario, contraseña débil) con la extensión REST Client de VS Code. Lanza primero "Login": el token se guarda solo para el resto de peticiones.

## Variables de entorno

**Backend** (`backend/.env`)

| Variable | Ejemplo | Para qué sirve |
|---|---|---|
| `PORT` | `3000` | Puerto de la API |
| `JWT_SECRET` | *(texto aleatorio, de 32 caracteres o más)* | Clave para firmar los tokens. **Nunca se sube al repositorio** |
| `CORS_ORIGIN` | `http://localhost:5173` | Única web que puede llamar a la API |
| `DB_FILE` | `gamelist.db` | Archivo de la base de datos SQLite |
| `NODE_ENV` | `development` | Con `production`, los errores se registran sin la traza completa |

Para generar un `JWT_SECRET`: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

**Frontend** (`frontend/.env`)

| Variable | Ejemplo | Para qué sirve |
|---|---|---|
| `VITE_API_URL` | `http://localhost:3000/api` | URL de la API. No es secreta: acaba en el navegador |

## Base de datos

```mermaid
erDiagram
  USERS ||--o{ GAMES : "tiene"
  USERS {
    integer id PK
    text email UK "en minúsculas"
    text password_hash "scrypt con sal"
    text created_at
  }
  GAMES {
    integer id PK
    integer user_id FK "ON DELETE CASCADE"
    text title "de 1 a 100 caracteres"
    text platform "PC, PlayStation, Xbox, Switch u Otra"
    text status "pendiente, jugando o terminado"
    text created_at
  }
```

El esquema está en [`backend/schema.sql`](backend/schema.sql) e incluye la clave foránea, `UNIQUE` y `CHECK`. Todas las consultas son parametrizadas (`?`), así que no hay riesgo de inyección SQL.

## API

URL base: `http://localhost:3000/api`. El cuerpo de las peticiones y de las respuestas va en JSON.
Las rutas marcadas con 🔑 necesitan la cabecera `Authorization: Bearer <token>`.

Todos los errores tienen el mismo formato: `{ "error": "Mensaje legible" }`.

| Método | Ruta | Cuerpo de la petición | Respuesta correcta | Errores |
|---|---|---|---|---|
| POST | `/auth/register` | `{ "email", "password" }` | `201 { "user": { "id", "email" } }` | `400` datos no válidos · `409` el email ya existe |
| POST | `/auth/login` | `{ "email", "password" }` | `200 { "token", "user": { "id", "email" } }` | `400` · `401` credenciales inválidas |
| GET | `/games` 🔑 | — | `200 { "games": [Game] }` (los tuyos, de más nuevo a más antiguo) | `401` |
| GET | `/games/:id` 🔑 | — | `200 { "game": Game }` | `400` id no válido · `401` · `404` |
| POST | `/games` 🔑 | `{ "title", "platform", "status"? }` | `201 { "game": Game }` | `400` · `401` |
| PUT | `/games/:id` 🔑 | `{ "title", "platform", "status" }` | `200 { "game": Game }` | `400` · `401` · `404` |
| DELETE | `/games/:id` 🔑 | — | `204` sin cuerpo | `400` · `401` · `404` |

Un `Game` tiene esta forma:
```json
{ "id": 1, "title": "Hollow Knight", "platform": "PC", "status": "jugando", "createdAt": "2026-12-09 10:30:00" }
```

**Reglas de validación** (las mismas en el frontend y en el backend):

| Campo | Regla |
|---|---|
| `email` | Formato de email, como máximo 255 caracteres. Se guarda en minúsculas |
| `password` | De 8 a 72 caracteres, con al menos una mayúscula, una minúscula y un número |
| `title` | Obligatorio, de 1 a 100 caracteres (se quitan los espacios de los extremos) |
| `platform` | `PC`, `PlayStation`, `Xbox`, `Switch` u `Otra` |
| `status` | `pendiente`, `jugando` o `terminado`. Es opcional al crear un juego y vale `pendiente` por defecto |

**Otros detalles:**
- El token caduca a la hora. No hay endpoint de logout: el frontend borra el token.
- Un juego de otro usuario responde `404`, igual que uno que no existe.

## Seguridad

- Contraseñas cifradas con scrypt y sal aleatoria; comparación en tiempo constante.
- JWT firmado con HS256 y caducidad de 1 hora; el secreto solo está en `.env`.
- Consultas parametrizadas en todas las operaciones (sin inyección SQL).
- Cada consulta de juegos filtra por `user_id`, así que nadie accede a datos de otro usuario.
- CORS limitado al origen del frontend, cuerpo de las peticiones limitado a 10 KB y errores sin trazas internas.
