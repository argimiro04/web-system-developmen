# Arquitectura general: tienda online de videojuegos, consolas y componentes de PC

> Documento para el equipo. Estado: **borrador para aprobar**. Las specs de `proyect/specs/` son la fuente de verdad: si algo de aquí no coincide con una spec, manda la spec hasta que se apruebe el cambio (ver la sección 5.3).
> Las partes que afectan a la seguridad están marcadas con **[SEGURIDAD]**.

![Arquitectura general](img/arquitectura.png)

<sub>Versión vectorial: [img/arquitectura.svg](img/arquitectura.svg)</sub>

---

## 1. Visión general

Una tienda online (SPA) con un catálogo en **tres pestañas**: **Videojuegos**, **Consolas** y **Componentes de PC**. Cualquiera puede ver el catálogo. Para comprar hay que registrarse. El pago es **simulado**. Un administrador gestiona el catálogo desde un panel con CRUD completo.

| Quién | Qué puede hacer |
|---|---|
| **Visitante** (sin sesión) | Ver el catálogo por pestañas y el detalle de cada producto, añadir al carrito (se guarda en el navegador), registrarse e iniciar sesión. |
| **Cliente** (`customer`) | Lo mismo que el visitante, y además confirmar la compra con "Pagar (simulado)", que crea un pedido, ver **Mis pedidos** y cerrar sesión. |
| **Administrador** (`admin`) | Lo mismo que el cliente, y además el **panel de administración**: crear, editar (incluido el stock) y borrar productos de cualquiera de las tres secciones. |

Con esto se cubre lo que pide el enunciado: CRUD de la entidad principal (los productos) en el dashboard, autenticación con rutas protegidas y varias vistas con enrutado en el cliente.

---

## 2. Componentes por capas

Tres capas, y cada una solo habla con la siguiente:

1. **Navegador (SPA React)**: vistas, enrutado, validación en el cliente, y carrito y token en `localStorage`. **Nunca** accede a la base de datos (REQ-GEN-01). Todas las peticiones pasan por **un único módulo cliente de API**.
2. **API Express**: cadena de middlewares (CORS → parseo de JSON con límite de tamaño → logger → rutas → autenticación y rol → validación → controlador → modelo). Al final, `unknownEndpoint` y `errorHandler` devuelven el formato común de error.
3. **PostgreSQL**: esquema normalizado. Solo se accede desde `models/`, con consultas parametrizadas, a través de un `Pool` de `pg`.

---

## 3. Estructura de carpetas

```
proyect/
├── backend/                     (Argimiro)
│   ├── app.js                   crea la app Express (sin listen); la importan los tests
│   ├── server.js                arranque: valida el entorno y hace app.listen
│   ├── config/env.js            lee y valida las variables de entorno [SEGURIDAD]
│   ├── routes/                  auth, products, categories, orders, health
│   ├── controllers/
│   ├── models/                  único sitio con SQL [SEGURIDAD]
│   ├── schemas/                 esquemas Zod [SEGURIDAD]
│   ├── middlewares/             requireAuth, requireRole, validate, requestLogger,
│   │                            unknownEndpoint, errorHandler [SEGURIDAD]
│   ├── db/
│   │   ├── pool.js
│   │   ├── migrate.js           npm run migrate
│   │   ├── seed.js              npm run seed [SEGURIDAD]
│   │   └── migrations/          001_create_users.sql, 002_create_categories.sql,
│   │                            003_create_products.sql, 004_create_orders.sql
│   ├── tests/                   node:test: auth/, products/, orders/, security/
│   ├── requests/*.http          peticiones de ejemplo (también sirven al frontend)
│   ├── .env.example             (versionado, con valores falsos)
│   └── .env.test.example        (versionado, con valores falsos)
├── frontend/                    (compañero)
│   ├── src/
│   │   ├── main.jsx, App.jsx    rutas de React Router
│   │   ├── api/                 client.js (fetch + token + errores), auth.js,
│   │   │                        products.js, orders.js, mocks/
│   │   ├── context/             AuthContext, CartContext
│   │   ├── components/          Navbar, CategoryTabs, ProductCard, ProductForm,
│   │   │                        ProtectedRoute, AdminRoute, Loading, ErrorMessage
│   │   ├── pages/               Catalog, ProductDetail, Cart, Orders, Login,
│   │   │                        Register, AdminProducts, NotFound
│   │   ├── utils/               validation.js (mismas reglas que el backend), money.js
│   │   └── styles/              CSS propio
│   └── .env.example
├── specs/                       specs con REQ (fuente de verdad)
├── informes/                    planes, revisiones y pentest
├── docs/                        este documento y su imagen
└── README.md                    documentación de la entrega
```

---

## 4. Modelo de datos

```mermaid
erDiagram
  USERS ||--o{ ORDERS : "realiza"
  ORDERS ||--|{ ORDER_ITEMS : "contiene"
  PRODUCTS ||--o{ ORDER_ITEMS : "aparece en"
  CATEGORIES ||--o{ PRODUCTS : "agrupa"

  USERS {
    int id PK
    varchar name
    varchar email UK "normalizado a minúsculas"
    varchar password_hash "bcrypt, nunca la contraseña"
    varchar role "customer o admin (CHECK)"
    timestamptz created_at
  }
  CATEGORIES {
    int id PK
    varchar slug UK "videojuegos, consolas, componentes-pc"
    varchar name
  }
  PRODUCTS {
    int id PK
    int category_id FK
    varchar name
    text description
    int price_cents "CHECK mayor que 0"
    int stock "CHECK mayor o igual que 0"
    varchar image_url "opcional"
    timestamptz created_at
    timestamptz updated_at
  }
  ORDERS {
    int id PK
    int user_id FK
    varchar status "paid o cancelled (CHECK)"
    timestamptz created_at
  }
  ORDER_ITEMS {
    int order_id PK, FK
    int product_id PK, FK
    int quantity "CHECK entre 1 y 10"
    int unit_price_cents "precio en el momento de la compra"
  }
```

**Decisiones:**

- **Una tabla `products` y otra `categories` para las tres secciones.** Las tres comparten los mismos campos (nombre, descripción, precio, stock e imagen), así que basta un único CRUD, una sola API y un solo formulario. Cada pestaña es `GET /api/products?category=<slug>`. Usar una tabla `categories` en vez de un `CHECK` sobre texto añade una FK y evita repetir nombres (3FN). Las categorías son fijas: se insertan en la migración y no tienen CRUD.
  - *Descartado:* una tabla por sección (triplica el código) y columnas específicas de cada tipo, como la plataforma o el socket (es complejidad que no necesitamos; ese dato va en la descripción).
- **Precio en céntimos (`INTEGER`)**: evita los errores de coma flotante en JavaScript. Además, `pg` devuelve los `NUMERIC` como texto. El frontend los muestra en EUR con `Intl.NumberFormat`.
- **El total del pedido no se guarda**: se calcula con `SUM(quantity * unit_price_cents)` (3FN). `unit_price_cents` sí se guarda porque es un **dato histórico**: si el precio cambia después, el pedido antiguo no debe cambiar.
- **`ON DELETE`**:
  - `orders.user_id` y `order_items.order_id`: `CASCADE`.
  - `order_items.product_id` y `products.category_id`: `RESTRICT`. No se puede borrar un producto que ya se ha vendido; la API responde `409`.
- **El carrito no está en la base de datos**: vive en el `localStorage` del navegador y se envía entero en `POST /api/orders` al pagar. Así nos ahorramos tablas y endpoints.

---

## 5. Roles y permisos

### 5.1 Matriz

| Acción | Visitante | Cliente | Admin |
|---|:-:|:-:|:-:|
| Ver el catálogo y el detalle | Sí | Sí | Sí |
| Registro y login | Sí | — | — |
| `GET /api/auth/me` | No (401) | Sí | Sí |
| Crear pedido (pago simulado) y ver **sus** pedidos | No (401) | Sí | Sí |
| Crear, editar y borrar productos | No (401) | No (**403**) | Sí |

### 5.2 Cómo funciona [SEGURIDAD]

- La columna `users.role` tiene `CHECK (role IN ('customer','admin'))` y por defecto vale `'customer'`.
- **El registro siempre crea un `customer`.** Si en el body llega un `role`, se descarta (REQ-API-05: sin asignación masiva). No existe ningún endpoint para hacerse admin.
- **El admin solo lo crea `npm run seed`**, con `ADMIN_EMAIL` y `ADMIN_PASSWORD` sacados del `.env` (nunca versionados).
- **El rol no va dentro del JWT** (el payload sigue siendo `{ sub }`). `requireAuth` ya carga el usuario de la base de datos, porque REQ-AUTH-06 exige comprobar que existe, y deja `req.user = { id, role }`. Así, si cambia el rol de alguien, el cambio vale al momento.
- `requireRole('admin')` va después de `requireAuth`: sin token o con un token inválido, `401`; con un token válido pero sin permiso, `403`.
- Que el frontend oculte el panel a quien no es admin es solo comodidad: **quien protege los datos es el backend**.
- Los pedidos siguen la regla de propiedad: la consulta lleva `WHERE id = $1 AND user_id = $2`, y si el pedido es de otro usuario, `404`.

### 5.3 Cambios pendientes en las specs aprobadas

Las specs 01, 02 y 03 ya están aprobadas. Estos cambios **hay que aprobarlos** antes de implementar:

- **01-auth**: añadir `role` al `user` que devuelven el registro, el login y `/me`. `req.user` pasa a ser `{ id, role }`, cargado de la base de datos. Nuevo requisito **REQ-AUTH-09**, autorización por rol: `403`, el rol nunca lo manda el cliente y el admin solo se crea con el seed.
- **03-database**:
  - columna `role` y las tablas `categories`, `products`, `orders` y `order_items` con sus FK, `ON DELETE` y `CHECK`;
  - la nueva lista de migraciones y el admin del seed creado con variables de entorno;
  - índices nuevos;
  - nuevo requisito **REQ-DB-08**: crear un pedido es atómico (una **transacción**).
- **02-backend** (cambios menores): actualizar el número de endpoints, añadir `403` y `409` a los errores habituales y permitir la cabecera `Authorization` en CORS.
- **04-entidad**: pasa a ser `04-catalogo.md` (productos), y se crea `06-pedidos.md`.

---

## 6. Mapa de la API

Todas las rutas van bajo `/api`, con cuerpo JSON y el formato de error de REQ-API-04. Las peticiones y respuestas en detalle se definirán en las specs 04 y 06.

| Grupo | Endpoints | Quién puede usarlos |
|---|---|---|
| Salud | `GET /health` | Público |
| Auth | `POST /auth/register`, `POST /auth/login` | Público |
| | `GET /auth/me` | Autenticado |
| Categorías | `GET /categories` (las 3 pestañas) | Público |
| Productos | `GET /products?category=<slug>`, `GET /products/:id` | Público |
| | `POST /products`, `PUT /products/:id`, `DELETE /products/:id` | **Admin** |
| Pedidos | `POST /orders` (pago simulado), `GET /orders` (los míos), `GET /orders/:id` (uno mío) | Autenticado |

En total son 13 endpoints (el enunciado pide un mínimo de 5).

**[SEGURIDAD] `POST /orders`:** el cliente solo envía `[{ productId, quantity }]`. **El precio lo pone el servidor**, que lo lee de la base de datos; nunca se acepta un precio enviado por el cliente. Descontar el stock y crear el pedido van en **una sola transacción**. Si no hay stock suficiente, la API responde `409` y no se guarda nada.

---

## 7. Flujo de autenticación

```mermaid
sequenceDiagram
  actor U as Usuario
  participant F as SPA React
  participant A as API Express
  participant D as PostgreSQL

  U->>F: Rellena el registro
  F->>F: Valida campos y contraseña (REQ-FE-06)
  F->>A: POST /api/auth/register
  A->>A: Zod + hash con bcrypt
  A->>D: INSERT users (role = customer)
  A-->>F: 201 user (sin hash)

  U->>F: Login
  F->>A: POST /api/auth/login
  A->>D: SELECT del usuario por email
  A->>A: bcrypt compare + firma JWT HS256 con sub
  A-->>F: 200 token + user (con role)
  F->>F: Guarda el token en localStorage

  U->>F: Pagar carrito (simulado)
  F->>A: POST /api/orders + Authorization Bearer token
  A->>A: requireAuth comprueba firma, algoritmo y caducidad
  A->>D: Carga el usuario (id, role)
  A->>D: Transacción: pedido + líneas + stock
  A-->>F: 201 pedido

  alt Token caducado, manipulado o ausente
    F->>A: GET /api/orders
    A-->>F: 401 Token inválido o caducado
    F->>F: Borra el token y redirige a /login
  end

  alt Un cliente intenta usar una ruta de admin
    F->>A: POST /api/products
    A-->>F: 403
  end

  U->>F: Logout
  F->>F: Borra token y usuario y vuelve a /login (sin llamar a la API)
```

---

## 8. Reparto e integración entre frontend y backend

**Reparto:** Argimiro se encarga de `backend/`, la base de datos, las specs 00 a 04 y 06, y el README. El compañero, de `frontend/` y de la spec 05. **La frontera entre los dos es solo la API HTTP.**

**Puntos de integración (el contrato):**

| Qué | Valor en desarrollo | Dónde |
|---|---|---|
| URL de la API | `VITE_API_URL=http://localhost:3000/api` | `frontend/.env`. No es secreta: todo lo que empieza por `VITE_` acaba en el navegador [1] |
| Origen permitido | `CORS_ORIGIN=http://localhost:5173` (el puerto por defecto de Vite) | `backend/.env` |
| Cabecera de autenticación | `Authorization: Bearer <token>` | `frontend/src/api/client.js` |
| Formato de error | `{ "error": { "message", "details": [{ "field", "message" }] } }` | REQ-API-04. Se muestra `message` y, si hay `details`, el mensaje de cada campo junto a él |
| Códigos que debe tratar el frontend | `400` (formulario), `401` (borrar el token e ir a `/login`), `403`, `404`, `409` (email repetido, sin stock o producto con ventas), `500` o sin conexión (mensaje genérico) | `client.js` |
| Dinero | Céntimos enteros (`price_cents`) | Formato con `Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' })` |
| Fechas | Texto en formato ISO 8601 | |

**Cómo trabajar en paralelo:**

1. Primero cerramos las peticiones y respuestas en las specs 04 y 06 (es el siguiente paso). A partir de ahí, cualquier cambio se avisa antes.
2. El frontend trabaja **con mocks** desde el primer día: `src/api/mocks/` devuelve datos con la forma exacta de la spec, incluidos los errores en el formato común. Con `VITE_USE_MOCKS=true`, `client.js` usa los mocks en lugar de `fetch`, sin añadir dependencias. Si se prefiere algo más realista, una alternativa es MSW [2].
3. El backend publica ejemplos reales en `backend/requests/*.http`, que sirven de documentación viva.
4. La integración se hace por hitos: (a) auth, (b) catálogo y CRUD de admin, (c) pedidos. En cada hito se pone `VITE_USE_MOCKS=false` y se prueba contra la API real con los datos del seed.

---

## 9. Alcance

**Entra (obligatorio para la entrega y la demo):**

- Registro, login y logout, contraseña con requisitos de complejidad, JWT y rutas protegidas en el frontend y en el backend.
- Catálogo público con las 3 pestañas y vista de detalle.
- Panel de admin con el CRUD completo de productos: confirmación antes de borrar y estados de carga y error.
- Carrito en el navegador → **pago simulado** → pedido → "Mis pedidos".
- Migraciones SQL, seed con datos ficticios, tests con `node:test` sobre la base de datos de tests y README con el diagrama ER y la documentación de la API.

**[SEGURIDAD] Pago simulado:** no hay pasarela de pago y **no existe ningún campo de tarjeta, IBAN ni otro dato de pago**, ni en la interfaz, ni en la API, ni en la base de datos. El botón dice "Pagar (simulado)" y el pedido se crea directamente en estado `paid`. Así no entramos en el ámbito de PCI DSS [3].

**No entra:** pagos reales, envíos y direcciones, emails, recuperación de contraseña, subida de imágenes, varias monedas, reseñas, refresh tokens y despliegue en la nube.

**Extras si sobra tiempo:** límite de intentos de login (REQ-AUTH-08), búsqueda y paginación en el catálogo, cancelar un pedido (devolviendo el stock), que el admin vea todos los pedidos e imágenes por producto.

**Guion de la demo (5 min):**

1. Abrir la tienda y cambiar de pestaña.
2. Registrarse, enseñando antes el error con una contraseña débil.
3. Añadir 2 productos al carrito y pagar (simulado).
4. Ver "Mis pedidos" y cerrar sesión.
5. Entrar como admin y crear, editar y borrar un producto.
6. Intentar entrar en `/admin` como cliente: redirige o da `403`.

---

## 10. Decisiones abiertas

1. ¿Los **pedidos** entran en el alcance obligatorio? (Recomendado: sí, pero después del CRUD de admin.)
2. ¿Tabla `categories` (recomendado) o columna `category` con `CHECK`?
3. Borrar un producto que ya tiene ventas: ¿responder `409` (recomendado) o borrado lógico (`is_active`)?
4. ¿Moneda **EUR** y precios en **céntimos**?
5. Imágenes: ¿`image_url` opcional (solo `https`) o una imagen fija por categoría en `frontend/public/`?
6. Producción: ¿Express sirve `frontend/dist` desde el mismo origen, o frontend y API van por separado?
7. Ruta del panel: ¿`/admin` (recomendado) o `/dashboard`?
8. Token en `localStorage` (como dice REQ-FE-05) o en `sessionStorage`.

---

**Referencias**

[1] Vite, "Env Variables and Modes": https://vite.dev/guide/env-and-mode
[2] Mock Service Worker: https://mswjs.io/docs/
[3] PCI Security Standards Council, PCI DSS: https://www.pcisecuritystandards.org/standards/pci-dss/
