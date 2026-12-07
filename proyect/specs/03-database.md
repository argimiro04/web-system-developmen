# 03 — Base de datos (PostgreSQL)

Peso en la nota: base de datos (1 punto). Diagrama ER: [docs/arquitectura.md §4](../docs/arquitectura.md#4-modelo-de-datos).

## Esquema

| Tabla | Columnas y restricciones |
|---|---|
| `users` | `id SERIAL PK`, `name VARCHAR(100) NOT NULL`, `email VARCHAR(255) NOT NULL UNIQUE`, `password_hash VARCHAR(255) NOT NULL`, `role VARCHAR(20) NOT NULL DEFAULT 'customer' CHECK (role IN ('customer','admin'))`, `created_at TIMESTAMPTZ NOT NULL DEFAULT now()` |
| `categories` | `id SERIAL PK`, `slug VARCHAR(50) NOT NULL UNIQUE`, `name VARCHAR(100) NOT NULL`. Filas fijas insertadas en la migración: `videojuegos`, `consolas`, `componentes-pc` |
| `products` | `id SERIAL PK`, `category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT`, `name VARCHAR(150) NOT NULL`, `description TEXT NOT NULL`, `price_cents INTEGER NOT NULL CHECK (price_cents > 0 AND price_cents <= 1000000)`, `stock INTEGER NOT NULL CHECK (stock >= 0)`, `image_url VARCHAR(500)` (opcional), `created_at`, `updated_at` |
| `orders` | `id SERIAL PK`, `user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE`, `status VARCHAR(20) NOT NULL DEFAULT 'paid' CHECK (status IN ('paid','cancelled'))`, `created_at` |
| `order_items` | `order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE`, `product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE RESTRICT`, `quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 10)`, `unit_price_cents INTEGER NOT NULL CHECK (unit_price_cents > 0)`, `PRIMARY KEY (order_id, product_id)` |

Dinero siempre en **céntimos de euro** (`INTEGER`). El total de un pedido no se guarda: se calcula con `SUM(quantity * unit_price_cents)`.

## Requisitos

### REQ-DB-01 [O] PostgreSQL
- Conexión con `pg` (`Pool`) configurada solo por variables de entorno (`DATABASE_URL`).

### REQ-DB-02 [O] Esquema normalizado con al menos 2 tablas relacionadas
- Las 5 tablas de arriba, en 3FN (sin datos duplicados entre tablas; el total del pedido se calcula, no se guarda).

### REQ-DB-03 [O] Relaciones y restricciones
- Las FK, `ON DELETE`, `NOT NULL`, `UNIQUE` y `CHECK` de la tabla de arriba.
- Dado un insert que viola una restricción, entonces la base de datos lo rechaza aunque la validación de la API fallara.
- Dado un producto que aparece en algún pedido, cuando se intenta borrar, entonces la base de datos lo impide y la API responde `409`.

### REQ-DB-04 [O] Migraciones y seed
- Scripts SQL numerados en `backend/db/migrations/`: `001_create_users.sql`, `002_create_categories.sql` (incluye las 3 categorías), `003_create_products.sql`, `004_create_orders.sql` (`orders` + `order_items`).
- `npm run migrate` los aplica en orden, una sola vez cada uno (tabla de control `schema_migrations`).
- `npm run seed` carga productos **ficticios** en las 3 categorías y crea el admin con `ADMIN_EMAIL` y `ADMIN_PASSWORD` del `.env`.
- 🔒 El seed rechaza una `ADMIN_PASSWORD` que no cumpla REQ-AUTH-02 y nunca la imprime.

### REQ-DB-05 [O] Consultas parametrizadas
- 🔒 Todas las consultas usan parámetros (`$1, $2...`). Ningún dato de entrada se concatena ni se interpola en el SQL.
- Dado `grep` de `query(\`` con `${` en `backend/`, entonces no hay resultados.
- Dado un payload de SQL injection en cualquier campo, entonces se guarda o se busca como texto literal y no altera la consulta (lo verifica el pentester).

### REQ-DB-06 [O] Base de datos de tests separada
- Los tests usan su propia base de datos (`.env.test`) y la dejan limpia entre tests.

### REQ-DB-07 [R] Índices
- Índices en `orders.user_id`, `products.category_id` y `order_items.product_id`.

### REQ-DB-08 [O] Pedido atómico
- 🔒 Crear un pedido va en una transacción (`BEGIN` / `COMMIT` / `ROLLBACK` con un cliente del pool).
- El precio de cada línea se lee de `products` dentro de la transacción; nunca se usa un precio enviado por el cliente.
- El stock se descuenta con `UPDATE products SET stock = stock - $1 WHERE id = $2 AND stock >= $1`, comprobando `rowCount`.
- Dado un pedido en el que algún producto no tiene stock suficiente, entonces `409` y no se guarda nada (ni pedido, ni líneas, ni cambios de stock).
