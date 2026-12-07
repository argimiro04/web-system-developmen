# Contrato de la API

> **Para el frontend y el backend.** Este documento fija el formato exacto de cada petición y respuesta.
> Las reglas de comportamiento (quién puede hacer qué y qué pasa en cada caso) están en las specs:
> [01-auth](../specs/01-auth.md), [02-backend](../specs/02-backend.md), [04-catalogo](../specs/04-catalogo.md) y [06-pedidos](../specs/06-pedidos.md).
> Si el contrato cambia, se avisa al otro **antes** de tocar el código.

## 0. Guía rápida para el frontend

| Qué | Valor |
|---|---|
| URL base | `VITE_API_URL`, en desarrollo `http://localhost:3000/api` |
| Formato | JSON en peticiones y respuestas (`Content-Type: application/json`) |
| Autenticación | Cabecera `Authorization: Bearer <token>` en las rutas marcadas con 🔑 (usuario con sesión) o 🛡️ (solo admin) |
| Nombres de campos | `camelCase` |
| Dinero | Céntimos de euro, enteros (`priceCents: 5999` son 59,99 €). Para mostrarlos: `Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(cents / 100)` |
| Fechas | Texto ISO 8601 en UTC (`"2026-12-07T10:30:00.000Z"`) |
| Ids | Enteros positivos |
| Mocks | Con `VITE_USE_MOCKS=true`, `src/api/mocks/` devuelve exactamente las formas de este documento, incluidos los errores |
| Usuarios de prueba | El admin lo crea el seed del backend. Sus credenciales **no** están en el repo: te las paso aparte. Los clientes se crean con el registro normal |

**Cómo tratar los errores en `client.js`:**

| Código | Qué hacer en el frontend |
|---|---|
| `400` | Mostrar `error.details` junto a cada campo del formulario (si no hay `details`, mostrar `error.message`) |
| `401` | Borrar el token y el usuario y redirigir a `/login` (en el login, mostrar `error.message`: "Credenciales inválidas") |
| `403` | Mostrar "No tienes permiso" (solo pasa si un cliente llama a una ruta de admin) |
| `404` | Mostrar "No encontrado" o la página 404 |
| `409` | Mostrar `error.message`; en el pago, marcar cada línea afectada con `error.details` |
| `413` | El formulario envía demasiado texto: mostrar `error.message` |
| `500` o sin conexión | Mensaje genérico ("Algo ha fallado, inténtalo de nuevo") |

## 1. Formato común

### Error (todas las rutas)
```json
{
  "error": {
    "message": "Datos no válidos",
    "details": [
      { "field": "password", "message": "Debe tener al menos una mayúscula" }
    ]
  }
}
```
`details` solo aparece en `400` (validación) y en `409` de stock (pedidos). `field` usa la ruta del campo en el body: `email`, `items.0.quantity`...

### Objetos

**User**
```json
{ "id": 1, "name": "Ana López", "email": "ana@example.com", "role": "customer" }
```
`role`: `"customer"` o `"admin"`.

**Category**
```json
{ "id": 1, "slug": "videojuegos", "name": "Videojuegos" }
```
Slugs fijos: `videojuegos`, `consolas`, `componentes-pc`.

**Product**
```json
{
  "id": 7,
  "name": "Mando inalámbrico",
  "description": "Mando compatible con PC y consola.",
  "priceCents": 5999,
  "stock": 12,
  "imageUrl": "https://example.com/mando.jpg",
  "category": { "slug": "consolas", "name": "Consolas" },
  "createdAt": "2026-12-07T10:30:00.000Z",
  "updatedAt": "2026-12-07T10:30:00.000Z"
}
```
`imageUrl` puede ser `null`; en ese caso el frontend muestra la imagen por defecto de la categoría.

**Order**
```json
{
  "id": 3,
  "status": "paid",
  "createdAt": "2026-12-07T11:00:00.000Z",
  "totalCents": 17997,
  "items": [
    { "productId": 7, "name": "Mando inalámbrico", "quantity": 3, "unitPriceCents": 5999, "subtotalCents": 17997 }
  ]
}
```
`unitPriceCents` es el precio en el momento de la compra (no cambia aunque luego cambie el del producto). `totalCents` y `subtotalCents` los calcula el servidor.

## 2. Endpoints

| # | Método | Ruta | Acceso | Respuesta correcta |
|---|---|---|---|---|
| 1 | GET | `/health` | Público | `200` |
| 2 | POST | `/auth/register` | Público | `201` |
| 3 | POST | `/auth/login` | Público | `200` |
| 4 | GET | `/auth/me` | 🔑 | `200` |
| 5 | GET | `/categories` | Público | `200` |
| 6 | GET | `/products` | Público | `200` |
| 7 | GET | `/products/:id` | Público | `200` |
| 8 | POST | `/products` | 🛡️ admin | `201` |
| 9 | PUT | `/products/:id` | 🛡️ admin | `200` |
| 10 | DELETE | `/products/:id` | 🛡️ admin | `204` |
| 11 | POST | `/orders` | 🔑 | `201` |
| 12 | GET | `/orders` | 🔑 | `200` |
| 13 | GET | `/orders/:id` | 🔑 | `200` |

En cualquier ruta 🔑 o 🛡️: sin token o con un token inválido → `401`. En las 🛡️, con un token de `customer` → `403`.
En cualquier ruta con `:id`: un id que no es un entero positivo → `400`.

### 1. `GET /health`
`200` → `{ "status": "ok" }`

### 2. `POST /auth/register`
```json
{ "name": "Ana López", "email": "ana@example.com", "password": "Secreta123" }
```
| Campo | Reglas |
|---|---|
| `name` | Texto, de 2 a 100 caracteres (se quitan los espacios de los extremos) |
| `email` | Email válido, máximo 255 caracteres. Se guarda en minúsculas |
| `password` | De 8 a 72 caracteres, con al menos una mayúscula, una minúscula y un número |

Cualquier otro campo (`role`, `id`...) se ignora.
- `201` → `{ "user": User }` (siempre con `role: "customer"`)
- `400` validación · `409` "El email ya está registrado"

### 3. `POST /auth/login`
```json
{ "email": "ana@example.com", "password": "Secreta123" }
```
- `200` → `{ "token": "<jwt>", "user": User }`
- `400` si falta algún campo · `401` "Credenciales inválidas" (es el mismo mensaje si el email no existe o si la contraseña está mal)

El token caduca en 1 hora. No hay endpoint de logout: el frontend borra el token.

### 4. `GET /auth/me` 🔑
- `200` → `{ "user": User }`
- `401` "Token inválido o caducado"

### 5. `GET /categories`
- `200` → `{ "categories": [Category, Category, Category] }` (en orden: videojuegos, consolas, componentes-pc)

### 6. `GET /products`
Query opcional: `?category=videojuegos` (uno de los 3 slugs).
- `200` → `{ "products": [Product, ...] }`, de más nuevo a más antiguo. Si no se pasa `category`, devuelve todos. Incluye los productos sin stock (`stock: 0`): el frontend los muestra como "Agotado".
- `400` si `category` no es uno de los 3 slugs

### 7. `GET /products/:id`
- `200` → `{ "product": Product }`
- `404` "Producto no encontrado"

### 8. `POST /products` 🛡️
```json
{
  "name": "Mando inalámbrico",
  "description": "Mando compatible con PC y consola.",
  "priceCents": 5999,
  "stock": 12,
  "category": "consolas",
  "imageUrl": "https://example.com/mando.jpg"
}
```
| Campo | Reglas |
|---|---|
| `name` | Texto, de 1 a 150 caracteres |
| `description` | Texto, de 1 a 2000 caracteres |
| `priceCents` | Entero, de 1 a 1.000.000 (hasta 10.000 €) |
| `stock` | Entero, de 0 a 10.000 |
| `category` | `videojuegos`, `consolas` o `componentes-pc` |
| `imageUrl` | Opcional. URL `https://` de hasta 500 caracteres, o `null` |

- `201` → `{ "product": Product }`
- `400` validación

### 9. `PUT /products/:id` 🛡️
El mismo body y las mismas reglas que en `POST` (se envía el producto completo).
- `200` → `{ "product": Product }` (con `updatedAt` nuevo)
- `400` validación · `404` "Producto no encontrado"

### 10. `DELETE /products/:id` 🛡️
- `204` sin cuerpo
- `404` "Producto no encontrado" · `409` "No se puede borrar un producto que ya se ha vendido" (hay que dejar su stock a 0)

### 11. `POST /orders` 🔑 (pago simulado)
```json
{ "items": [ { "productId": 7, "quantity": 3 }, { "productId": 2, "quantity": 1 } ] }
```
| Campo | Reglas |
|---|---|
| `items` | De 1 a 20 líneas, sin `productId` repetidos |
| `items[].productId` | Entero positivo |
| `items[].quantity` | Entero, de 1 a 10 |

**No se envía ningún precio ni total**: los pone el servidor. Tampoco existe ningún dato de pago.
- `201` → `{ "order": Order }`
- `400` validación · `404` "Producto no encontrado" (con `details` del campo, por ejemplo `items.1.productId`)
- `409` "Stock insuficiente", con un `details` por cada línea afectada:
  ```json
  { "error": { "message": "Stock insuficiente", "details": [ { "field": "items.0.quantity", "message": "Solo quedan 2 unidades" } ] } }
  ```
  Si responde `409`, no se ha guardado nada.

### 12. `GET /orders` 🔑
- `200` → `{ "orders": [Order, ...] }`: **solo los del usuario del token**, de más nuevo a más antiguo. Lista vacía si no tiene ninguno.

### 13. `GET /orders/:id` 🔑
- `200` → `{ "order": Order }`
- `404` "Pedido no encontrado" (también si el pedido existe pero es de otro usuario)
