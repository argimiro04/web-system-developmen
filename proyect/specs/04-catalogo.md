# 04 — Catálogo (categorías y productos)

Entidad principal del CRUD. Formatos exactos: [docs/api.md](../docs/api.md) (endpoints 5 a 10).

## Requisitos

### REQ-CAT-01 [O] Listar categorías
- Dado cualquier visitante, cuando llama a `GET /api/categories`, entonces `200` con las 3 categorías en orden fijo (videojuegos, consolas, componentes-pc).

### REQ-CAT-02 [O] Listar productos por pestaña
- Dado `?category=consolas`, entonces `200` solo con productos de esa categoría, de más nuevo a más antiguo.
- Dado que no se pasa `category`, entonces `200` con todos los productos.
- Dado `category` con un valor que no es uno de los 3 slugs (incluido un payload de SQL injection), entonces `400`.
- Es público: no necesita token.

### REQ-CAT-03 [O] Detalle de producto
- Dado un id existente, entonces `200` con el producto y su categoría.
- Dado un id inexistente, entonces `404`; dado un id que no es un entero positivo, entonces `400`.

### REQ-CAT-04 [O] Crear producto (admin)
- Dado un admin y datos válidos, entonces `201` y el producto aparece en el listado de su categoría.
- Dados datos inválidos (precio ≤ 0 o con decimales, stock negativo, categoría inexistente, `imageUrl` que no es `https://`...), entonces `400` con detalle por campo.
- 🔒 Dado un `customer`, entonces `403`; sin token, `401` (REQ-AUTH-09). En ambos casos no se crea nada.
- 🔒 `id`, `createdAt` y `updatedAt` enviados en el body se ignoran.

### REQ-CAT-05 [O] Editar producto (admin)
- Dado un admin, un id existente y un body completo válido, entonces `200`, los campos cambian y `updatedAt` se actualiza.
- Dado un id inexistente, entonces `404`. Con datos inválidos, `400` y el producto no cambia.
- 🔒 Dado un `customer`, entonces `403` y el producto no cambia.

### REQ-CAT-06 [O] Borrar producto (admin)
- Dado un admin y un producto sin ventas, entonces `204` y deja de aparecer en el listado.
- Dado un producto que aparece en algún pedido, entonces `409` y sigue existiendo (REQ-DB-03).
- Dado un id inexistente, entonces `404`. 🔒 Dado un `customer`, entonces `403`.

### REQ-CAT-07 [O] Seguridad del contenido
- 🔒 `name`, `description` e `imageUrl` se guardan tal cual (con consultas parametrizadas) y se devuelven como texto; el frontend nunca los pinta como HTML (REQ-FE-05).
- 🔒 `imageUrl` solo admite `https://` (evita `javascript:` y `data:`).

### REQ-CAT-08 [X] Búsqueda y paginación
- `?q=texto&page=1&limit=12`, validados con Zod, con búsqueda parametrizada (`ILIKE $1`).
