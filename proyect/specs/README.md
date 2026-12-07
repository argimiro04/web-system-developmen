# Especificaciones del proyecto final

Fuente: enunciado "Final Project" de Web System Development (Universidad Loyola).
Estas specs son la **fuente de verdad** (SDD): si el comportamiento cambia, primero cambia la spec y después los tests y el código.

## Índice

| Archivo | Ámbito | Responsable | Estado |
|---|---|---|---|
| [00-general.md](00-general.md) | Arquitectura, configuración y buenas prácticas | Argimiro | Borrador |
| [01-auth.md](01-auth.md) | Autenticación JWT | Argimiro | Aprobada |
| [02-backend.md](02-backend.md) | Servidor Express, middlewares, errores, CORS y validación | Argimiro | Aprobada |
| [03-database.md](03-database.md) | PostgreSQL: esquema, migraciones y consultas | Argimiro | Aprobada |
| [04-catalogo.md](04-catalogo.md) | Categorías y productos (CRUD de admin) | Argimiro | Aprobada |
| [05-frontend.md](05-frontend.md) | Requisitos del frontend | Compañero | Borrador |
| [06-pedidos.md](06-pedidos.md) | Pedidos con pago simulado | Argimiro | Aprobada |

Formatos exactos de peticiones y respuestas (contrato con el frontend): [docs/api.md](../docs/api.md).

## Convenciones

- Cada requisito tiene un id: `REQ-<ÁREA>-<NN>` (por ejemplo, `REQ-AUTH-03`). No se renumeran: si uno se elimina, se marca como `(retirado)`.
- Cada requisito tiene **criterios de aceptación** en formato *Dado / Cuando / Entonces*. Cada criterio se convierte en al menos un test.
- Los tests citan el id en su nombre: `test('REQ-AUTH-03: login con contraseña incorrecta devuelve 401', ...)`.
  Así `grep REQ-AUTH-03` lleva de la spec al test y del test al código.
- Prioridad: **[O]** obligatorio por el enunciado, **[R]** recomendado (seguridad o calidad), **[X]** extra si sobra tiempo.

## Estados

`Borrador` → `Aprobada` (el usuario la valida) → `Implementada` (todos sus tests en verde) → `Verificada` (revisor y pentester sin hallazgos abiertos).
