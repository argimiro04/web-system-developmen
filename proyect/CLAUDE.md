# Proyecto final — Web System Development

Aplicación full-stack (Vite + React / Node + Express / PostgreSQL / JWT) para la asignatura.
Todo el trabajo del proyecto vive dentro de `proyect/`. No tocar `exercises/`.

## Reparto

- **Argimiro (este usuario):** arquitectura general, backend y base de datos.
- **Compañero:** frontend (Vite + React). No implementar el frontend salvo que se pida.

## Reglas obligatorias (no olvidar nunca)

1. **Señalar archivos sensibles para revisión manual.** Al terminar cualquier tarea, incluir en la
   respuesta una sección `🔒 Revisar a mano` con los archivos tocados que afectan a la seguridad
   y por qué. Siempre cuentan como sensibles:
   - autenticación y JWT (firma, verificación, expiración, middleware de rutas protegidas),
   - hashing y requisitos de contraseña,
   - cualquier consulta SQL y la capa de acceso a datos,
   - validación de entrada (esquemas Zod),
   - configuración de CORS, manejo de errores (que no filtre stack traces ni datos),
   - `.env.example`, `.gitignore`, scripts de migración/seed.
2. **Ningún secreto en archivos versionados.** Contraseñas, claves JWT, cadenas de conexión, tokens:
   siempre en `.env` (ignorado por git). En el repo solo va `.env.example` con nombres de variables y
   valores de ejemplo falsos. Antes de cada commit, comprobar que no se cuela ningún secreto.
3. **Secretos para el compañero.** Si el compañero necesita alguna clave, escribirla en
   `proyect/SECRETOS-COMPANERO.md` (está en `.gitignore`). El usuario se la pasa por otro canal.
   Nunca enlazar ese archivo desde el README ni copiar su contenido a otro sitio.

## Convenciones técnicas (heredadas de los ejercicios 05–06)

- Express 5, ES modules (`"type": "module"`), `node --env-file=.env`.
- `pg` con **consultas parametrizadas** (`$1, $2…`) siempre; nunca concatenar SQL.
- Validación con Zod en el backend; validación también en el cliente.
- Estructura backend: `routes/`, `controllers/`, `models/`, `middlewares/`, `db/` (migraciones + seed).
- ESLint configurado. Commits pequeños y descriptivos; trabajar en rama y abrir PR, nunca push a `main`.
- Separar configuración de desarrollo y producción (`NODE_ENV`).

## Documentos clave

- `specs/`: requisitos con criterios de aceptación (fuente de verdad del comportamiento).
- `docs/api.md`: contrato exacto de la API con el frontend. Cambiarlo exige avisar al compañero.
- `docs/arquitectura.md`: arquitectura general aprobada.

## Metodología: SDD + TDD

- **SDD (Spec-Driven Development):** las specs de `specs/` son la fuente de verdad. Nada se implementa
  sin un requisito `REQ-...` aprobado por el usuario. Si cambia el comportamiento, primero se cambia la spec.
- **TDD:** por cada requisito, primero los tests que fallan (rojo), después el código mínimo que los pasa
  (verde) y luego refactor. Los tests citan el id del requisito en su nombre.
- Tests del backend con el runner nativo de Node (`node:test`) contra una base de datos de tests (`.env.test`).
- Commits que muestran el ciclo: `test(auth): REQ-AUTH-04 login (rojo)` → `feat(auth): REQ-AUTH-04 login`.

## Flujo de agentes

Agentes: `arquitecto`, `programador`, `revisor` y `documentador` (globales, en `~/.claude/agents/`) y
`pentester` (del repo, en `.claude/agents/pentester.md` de la raíz; se carga abriendo Claude Code desde la raíz del repo).

1. **Spec**: el orquestador (Claude principal) redacta o actualiza la spec → **el usuario la aprueba**.
2. **Plan**: `arquitecto` convierte la spec en un plan técnico en `informes/` (archivos, tablas, endpoints,
   lista de tests por requisito) → **el usuario lo aprueba**.
3. **Rojo**: `programador` escribe los tests de los criterios de aceptación y comprueba que fallan. Commit.
4. **Verde + refactor**: `programador` implementa lo mínimo para pasarlos, `npm test` y `npm run lint` en verde. Commit.
5. **Revisión**: `revisor` comprueba calidad, seguridad, secretos y **trazabilidad** (cada criterio de la
   spec tiene su test y los tests se escribieron antes que el código).
6. **Pentest** (solo en hitos: auth terminada, CRUD con BD terminado y antes de entregar): `pentester`
   ataca en local y deja tests de regresión en `backend/tests/security/` que fallan si el fallo existe.
7. Los hallazgos de 5 y 6 vuelven al paso 3 o 4. Cuando no queda ninguno abierto, la spec pasa a `Verificada`.
8. **Docs**: `documentador` actualiza el README; el orquestador da la lista `🔒 Revisar a mano`; PR contra `main`.
