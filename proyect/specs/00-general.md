# 00 — Arquitectura general y buenas prácticas

Peso en la nota: arquitectura general (2 puntos).

## Estructura

```
proyect/
├── backend/     Node.js + Express (API REST)
├── frontend/    Vite + React
├── specs/       estas especificaciones
├── informes/    planes del arquitecto e informes de revisión y pentest
├── docs/        arquitectura general y diagramas
└── README.md    documentación de la entrega
```

Backend y frontend son proyectos npm independientes que se comunican **solo por la API HTTP** (JSON).

## Requisitos

### REQ-GEN-01 [O] Separación frontend/backend
El frontend nunca accede a la base de datos; todo pasa por la API.
- Dado el código del frontend, cuando se busca `pg` o SQL, entonces no aparece.

### REQ-GEN-02 [O] Configuración por variables de entorno
Toda la configuración (puerto, base de datos, secreto JWT, origen CORS, entorno) se lee de variables de entorno.
- Dado el repositorio, cuando se busca un secreto o una cadena de conexión con contraseña, entonces no aparece en ningún archivo versionado.
- Dados `backend/.env.example`, `backend/.env.test.example` y `frontend/.env.example`, entonces documentan todas las variables con valores falsos (incluidas `ADMIN_EMAIL` y `ADMIN_PASSWORD`, que solo usa el seed).
- Dada una variable obligatoria que falta, cuando arranca el backend, entonces termina con un mensaje claro que dice qué variable falta (sin mostrar valores).

### REQ-GEN-03 [O] Desarrollo y producción separados
- Dado `NODE_ENV=production`, entonces los errores no devuelven stack traces y el frontend se sirve como build (`npm run build`).
- Dado `NODE_ENV=test`, entonces el backend usa la base de datos de tests (`.env.test`), nunca la de desarrollo.

### REQ-GEN-04 [O] Git
- `.gitignore` excluye `node_modules/`, `dist/`, `.env*` (salvo `.env.example` y `.env.*.example`) y `SECRETOS-COMPANERO.md`.
- Commits pequeños con mensajes descriptivos; trabajo en ramas y PR contra `main`.

### REQ-GEN-05 [O] Organización y nombres
- Backend en capas: `routes/` → `controllers/` → `models/` (SQL) con `middlewares/` y `db/`.
- ESLint sin errores (`npm run lint`) en backend y frontend.

### REQ-GEN-06 [O] Documentación de entrega
`proyect/README.md` incluye: descripción y funcionalidades, stack, instalación local paso a paso, variables de entorno, diagrama ER y documentación de la API (endpoints, métodos, formatos de petición y respuesta).
- Dado un ordenador limpio con Node y PostgreSQL, cuando el profesor sigue el README, entonces la app arranca sin pasos no documentados.

### REQ-GEN-07 [O] Tests automáticos (TDD)
- `npm test` en el backend ejecuta todos los tests contra la base de datos de tests y termina en verde.
- Cada requisito `[O]` del backend tiene al menos un test que cita su id.
