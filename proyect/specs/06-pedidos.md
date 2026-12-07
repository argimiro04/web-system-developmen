# 06 — Pedidos (pago simulado)

Formatos exactos: [docs/api.md](../docs/api.md) (endpoints 11 a 13). Todas las rutas necesitan token (`customer` o `admin`).

## Requisitos

### REQ-ORD-01 [O] Crear pedido
- Dado un usuario con sesión y un carrito válido con stock suficiente, cuando llama a `POST /api/orders`, entonces `201` con el pedido en estado `paid`, sus líneas y `totalCents`.
- Dado ese pedido, entonces el stock de cada producto ha bajado en la cantidad comprada.
- Dado un carrito inválido (vacío, más de 20 líneas, cantidad fuera de 1 a 10, `productId` repetido), entonces `400`.
- Dado un `productId` inexistente, entonces `404` y no se guarda nada.

### REQ-ORD-02 [O] El servidor pone los precios
- 🔒 Dado un body con `price`, `priceCents`, `unitPriceCents`, `total` o `totalCents`, entonces se ignoran: el precio de cada línea es el de la base de datos en ese momento y el total se calcula en el servidor.
- 🔒 Dado un body con `userId` o `status`, entonces se ignoran: el pedido es del usuario del token y su estado es `paid`.

### REQ-ORD-03 [O] Stock y atomicidad
- Dado un carrito en el que alguna línea pide más unidades de las que hay, entonces `409` con un `details` por línea afectada y **no se guarda nada**: ni pedido, ni líneas, ni cambios de stock (REQ-DB-08).
- Dados dos pedidos simultáneos por la última unidad, entonces uno recibe `201` y el otro `409`; el stock nunca queda negativo.

### REQ-ORD-04 [O] Listar mis pedidos
- Dado un usuario con pedidos, entonces `GET /api/orders` devuelve `200` **solo con los suyos**, de más nuevo a más antiguo, cada uno con sus líneas y su total.
- Dado un usuario sin pedidos, entonces `200` con `orders: []`.

### REQ-ORD-05 [O] Ver un pedido
- Dado el id de un pedido propio, entonces `200`.
- 🔒 Dado el id de un pedido de otro usuario, entonces `404`, idéntico al de un id inexistente (mismo código y mismo mensaje).

### REQ-ORD-06 [O] Propiedad en el SQL
- 🔒 La consulta del pedido filtra por `id` **y** `user_id` en la misma sentencia (`WHERE id = $1 AND user_id = $2`), no con una comprobación aparte en JavaScript.

### REQ-ORD-07 [O] Pago simulado
- 🔒 No existe ningún campo de tarjeta, IBAN ni otro dato de pago en la API ni en la base de datos.

### REQ-ORD-08 [X] Cancelar pedido
- `PUT /api/orders/:id` con `{ "status": "cancelled" }` sobre un pedido propio en estado `paid` lo cancela y devuelve el stock, en una transacción.
