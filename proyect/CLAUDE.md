# Proyecto final — Web System Development

Aplicación full-stack (Vite + React / Node + Express / base de datos SQL / JWT) para la asignatura.
Todo el trabajo del proyecto vive dentro de `proyect/`. No tocar `exercises/`.

**Principio:** el proyecto más sencillo que cumpla todos los requisitos del enunciado, con el mínimo
de código y el mínimo de archivos. Sin tests ni specs formales: se comprueba a mano.
Antes de añadir un archivo o una dependencia, preguntarse si un requisito lo exige.

## Reparto

- **Argimiro (este usuario):** arquitectura general, backend y base de datos.
- **Alfredo:** frontend (Vite + React). No implementar el frontend salvo que se pida.

## Reglas obligatorias (no olvidar nunca)

1. **Señalar archivos sensibles para revisión manual.** Al terminar cualquier tarea, incluir en la
   respuesta una sección `🔒 Revisar a mano` con los archivos tocados que afectan a la seguridad
   y por qué: autenticación y JWT, contraseñas, consultas SQL, validación de entrada, CORS,
   manejo de errores, `.env.example`, `.gitignore` y el script de inicialización de la base de datos.
2. **Ningún secreto en archivos versionados.** Contraseñas, claves JWT y tokens van siempre en `.env`
   (ignorado por git). En el repo solo va `.env.example`, con valores de ejemplo falsos.
3. **Secretos para el compañero.** Si Alfredo necesita alguna clave, escribirla en
   `proyect/SECRETOS-COMPANERO.md` (ignorado por git). El usuario se la pasa por otro canal.

## Convenciones

- Consultas SQL siempre parametrizadas (`?` o `$1`); nunca concatenar datos en el SQL.
- Commits pequeños y descriptivos, en una rama, con PR contra `main`. Nunca push a `main`.
