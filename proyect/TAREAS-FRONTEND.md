# Frontend: qué hay que hacer (Alfredo)

Hemos reiniciado el proyecto en la versión más sencilla que cumple el enunciado: **una lista personal de videojuegos**.
El contrato de la API (endpoints, cuerpos, respuestas, errores y reglas de validación) está en el [README](README.md#api). Este archivo se borra antes de la entrega.

**Objetivo: el mínimo de código y de archivos.** Nada de carrito, catálogo, admin ni librerías extra (solo React Router).

## Archivos

```
proyect/frontend/
├── package.json, vite.config.js, index.html   (plantilla de Vite + React, limpia)
├── .env.example                               VITE_API_URL=http://localhost:3000/api
└── src/
    ├── main.jsx       React Router: /login, /register, / (protegida) y una 404
    ├── api.js         la única función que hace fetch
    ├── Login.jsx
    ├── Register.jsx
    ├── Games.jsx      el dashboard con el CRUD
    └── App.css
```

## Requisitos del enunciado y cómo cumplirlos

| Requisito | Qué hacer |
|---|---|
| Vite + React, diseño con CSS | Plantilla de Vite limpia y un solo `App.css` |
| Varias vistas con enrutado en el cliente | `/login`, `/register`, `/` y 404 con React Router |
| Login, registro y logout | Formularios que llaman a `POST /auth/login` y `POST /auth/register`. El logout borra el token y vuelve a `/login` |
| Dashboard con CRUD | En `Games.jsx`: listar, crear, editar (título, plataforma y estado) y borrar, con confirmación antes de borrar |
| Leer y mostrar datos de la API | Todo pasa por `api.js` |
| Estados de carga y mensajes de error | Mostrar "Cargando..." mientras espera, y `error` de la respuesta (`{ "error": "..." }`) si falla |
| Validación en el cliente | Las mismas reglas que la tabla de validación del README, con un mensaje por campo antes de enviar |
| Rutas protegidas | Si no hay token, `/` redirige a `/login` |
| Guardar y gestionar el token | `localStorage`. `api.js` añade `Authorization: Bearer <token>` y, si recibe un `401`, borra el token y redirige a `/login` |

## `api.js` (idea)

```js
const API = import.meta.env.VITE_API_URL

export async function api(path, { method = 'GET', body } = {}) {
  const token = localStorage.getItem('token')
  const res = await fetch(API + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  })
  if (res.status === 401 && token) {
    localStorage.removeItem('token')
    location.href = '/login'
  }
  if (res.status === 204) return null
  const data = await res.json()
  if (!res.ok) throw new Error(data.error)
  return data
}
```

## Seguridad

- Nunca usar `dangerouslySetInnerHTML`. Los títulos de los juegos los escribe el usuario.
- Contraseña: `/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,72}$/` (la misma que en el backend).
- Para probar en local no necesitas ninguna clave mía: el backend usa tu propio `.env` con cualquier `JWT_SECRET` aleatorio (ver el README).
