# 04 — Entidad principal (CRUD)

> **Se sustituye en el siguiente paso** por `04-catalogo.md` (productos, CRUD de admin) y `06-pedidos.md` (pedidos del cliente),
> según [docs/arquitectura.md](../docs/arquitectura.md). Los requisitos genéricos de abajo (sobre todo REQ-ITEM-06, propiedad en el SQL) se trasladan a esas specs.

## Endpoints

| Método | Ruta | Auth | Respuesta correcta |
|---|---|---|---|
| GET | `/api/<items>` | Sí | `200` lista de los items **del usuario** |
| GET | `/api/<items>/:id` | Sí | `200` el item |
| POST | `/api/<items>` | Sí | `201` el item creado |
| PUT | `/api/<items>/:id` | Sí | `200` el item actualizado |
| DELETE | `/api/<items>/:id` | Sí | `204` sin cuerpo |

## Campos

_Por definir según el dominio: nombre, tipo, obligatorio, reglas (longitud, rango, valores permitidos)._

## Requisitos

### REQ-ITEM-01 [O] Crear
- Dados datos válidos y un token válido, entonces `201` con el item, cuyo `user_id` es el del token.
- Dados datos inválidos, entonces `400` con detalle por campo.

### REQ-ITEM-02 [O] Listar
- Dado un usuario con items, entonces solo recibe los suyos, ordenados por fecha de creación descendente.
- Dado un usuario sin items, entonces `200 []`.

### REQ-ITEM-03 [O] Obtener uno
- Dado el id de un item propio, entonces `200`.
- Dado un id inexistente **o de otro usuario**, entonces `404` (no `403`, para no revelar que existe).

### REQ-ITEM-04 [O] Actualizar
- `PUT` sustituye los campos editables (body completo validado igual que al crear).
- Dado un item de otro usuario, entonces `404` y el item no cambia.
- `updated_at` se actualiza.

### REQ-ITEM-05 [O] Borrar
- Dado un item propio, entonces `204` y deja de aparecer en la lista.
- Dado un item de otro usuario, entonces `404` y el item sigue existiendo.

### REQ-ITEM-06 [O] Propiedad en el SQL
- 🔒 Las consultas de obtener, actualizar y borrar filtran por `id` **y** `user_id` en la misma sentencia (`WHERE id = $1 AND user_id = $2`), no con una comprobación aparte en JavaScript.

### REQ-ITEM-07 [X] Filtros y paginación
- `GET /api/<items>?page=1&limit=10` (y filtros propios del dominio), validados con Zod.
