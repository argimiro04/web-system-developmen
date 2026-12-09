# 05 — Frontend (Vite + React)

Peso en la nota: frontend (2 puntos). Responsable: Alfredo. Esta spec es el contrato con el backend.
Estado: **Aprobada** (2026-12-07). Cambio aprobado el 2026-12-09: `/` pasa a ser una página de inicio.

Tienda online de videojuegos, consolas y componentes de PC (ver [docs/arquitectura.md](../docs/arquitectura.md)).
Cualquiera ve el catálogo y llena el carrito; para pagar (simulado) hay que iniciar sesión; el admin gestiona los productos.

## Vistas

| Ruta | Página | Acceso |
|---|---|---|
| `/` | Inicio: bienvenida con un enlace a cada sección del catálogo | Público |
| `/catalogo/:categoria` | Catálogo de una pestaña: `videojuegos`, `consolas`, `componentes-pc` | Público |
| `/productos/:id` | Detalle de producto | Público |
| `/carrito` | Carrito y botón "Pagar (simulado)" | Público (pagar exige sesión) |
| `/pedidos` | Mis pedidos | Sesión iniciada |
| `/admin` | Panel de productos (CRUD) | Solo `admin` |
| `/login`, `/register` | Formularios de acceso | Público |
| `*` | Página 404 | Público |

## Contrato de datos provisional (para los mocks)

Lo de auth sale de la spec 01 (aprobada). Lo de productos y pedidos es **provisional** hasta que Argimiro escriba
`04-catalogo.md` y `06-pedidos.md`; cuando se aprueben, mandan ellas y los mocks se ajustan.

```js
// Product
{ id: 1, category: "videojuegos", name: "…", description: "…",
  price_cents: 5999, stock: 12, image_url: "https://…" | null,
  created_at: "2026-12-01T10:00:00.000Z", updated_at: "…" }

// GET  /api/categories            → 200 [{ slug, name }]
// GET  /api/products?category=… → 200 [Product]
// GET  /api/products/:id          → 200 Product | 404
// POST /api/products, PUT /api/products/:id (admin)
//      body { category, name, description, price_cents, stock, image_url } → 201/200 Product
// DELETE /api/products/:id (admin) → 204 | 409 si tiene ventas

// POST /api/orders   body { items: [{ productId, quantity }] }   → 201 Order | 409 sin stock
// GET  /api/orders   → 200 [Order] (solo los míos, más reciente primero)
// Order
{ id: 7, status: "paid", created_at: "…", total_cents: 11998,
  items: [{ product_id: 1, name: "…", quantity: 2, unit_price_cents: 5999 }] }
```

Errores: siempre `{ error: { message, details?: [{ field, message }] } }` (REQ-API-04).

## Requisitos

### REQ-FE-01 [O] Vite + React y CSS
- Proyecto en `proyect/frontend/` creado con Vite (plantilla React). Estilos con CSS propio (sin frameworks de componentes).
- La URL de la API se lee de `VITE_API_URL` (en `frontend/.env`, con un `frontend/.env.example`). Esta variable no es secreta: todo lo que empieza por `VITE_` acaba en el navegador, así que **nunca** se ponen claves ahí.
- ESLint sin errores (`npm run lint`).

### REQ-FE-02 [O] Varias vistas con enrutado en el cliente
- Con React Router, las rutas de la tabla de vistas.
- Dada `/`, entonces se muestra una página de bienvenida ("Bienvenido a Tienda Gamer") con un enlace a cada una de las 3 secciones del catálogo. El nombre de la tienda en la barra lleva a `/`.
- Dada una ruta que no existe, entonces se muestra la página 404 con un enlace al inicio.
- Dada `/catalogo/<slug desconocido>`, entonces se muestra la 404.
- La barra de navegación muestra: pestañas del catálogo, carrito con el número de unidades, y según la sesión "Iniciar sesión / Registrarse" o "Mis pedidos / Salir" (y "Admin" solo si `role === 'admin'`). La pestaña de la sección actual se marca como activa; en el inicio no hay ninguna activa.

### REQ-FE-03 [O] Rutas protegidas
- Dado un usuario sin token (o con token caducado), cuando entra en `/pedidos` o `/admin`, entonces se le redirige a `/login`, y tras iniciar sesión vuelve a la página que pedía.
- Dado un `customer`, cuando entra en `/admin`, entonces se le redirige al catálogo (el backend responde `403` de todos modos).
- Dado un `401` de cualquier petición con token, entonces se borra la sesión y se redirige a `/login`.

### REQ-FE-04 [O] Login, registro y logout
- Login y registro con formularios que llaman a `POST /api/auth/login` y `POST /api/auth/register`.
- Dado un registro correcto (`201`), entonces se hace login automático con las mismas credenciales y se va al catálogo.
- Dado un `401` en el login, entonces se muestra "Credenciales inválidas" sin indicar qué campo falla.
- Dado un `409` en el registro, entonces se muestra el mensaje junto al campo email.
- Logout: borra el token y los datos del usuario (no el carrito) y vuelve a `/login`, sin llamar a la API.
- Al cargar la app con un token guardado, se llama a `GET /api/auth/me` para recuperar el usuario; si responde `401`, se borra la sesión.

### REQ-FE-05 [O] Almacenamiento y uso del token
- 🔒 El token se guarda en `localStorage` y se envía en `Authorization: Bearer <token>` **solo** desde `src/api/client.js`; ningún otro módulo lee el token ni llama a `fetch`.
- 🔒 Nunca se usa `dangerouslySetInnerHTML` (con `localStorage`, un XSS permitiría robar el token). Las descripciones de producto se pintan como texto.
- 🔒 Las imágenes solo se cargan si `image_url` empieza por `https://`; si no, se usa la imagen por defecto de la categoría.

### REQ-FE-06 [O] Validación en el cliente
- Mismas reglas que el backend, con mensajes por campo antes de enviar (no se hace la petición si hay errores):
  - Registro: nombre obligatorio; email con formato válido; contraseña según REQ-AUTH-02 (8–72 caracteres, una mayúscula, una minúscula y un número), indicando qué regla falla.
  - Producto (admin): las reglas de `04-catalogo.md` (provisionalmente: nombre 1–120, descripción obligatoria, precio en euros > 0 con hasta 2 decimales, stock entero ≥ 0, categoría de las 3, `image_url` vacía o `https://`).
- Dados `details` en un `400` del backend, entonces cada mensaje se muestra junto a su campo.

### REQ-FE-07 [O] Panel de admin (CRUD)
- En `/admin`, lista todos los productos (filtrables por categoría), y permite crear, editar (incluido el stock) y borrar.
- El precio se introduce en euros y se envía en céntimos (`price_cents`, entero).
- Antes de borrar se pide confirmación; dado un `409` (producto con ventas), se muestra el mensaje del backend y el producto sigue en la lista.
- Tras crear, editar o borrar, la lista se actualiza sin recargar la página.

### REQ-FE-08 [O] Estados de carga y errores
- Cada petición muestra un estado de carga y, si falla, el `error.message` del backend (formato REQ-API-04) o "No se pudo conectar con el servidor" si no hay conexión.
- Los botones de envío se desactivan mientras la petición está en curso (evita pedidos duplicados).

### REQ-FE-09 [O] Mocks para trabajar en paralelo
- Con `VITE_USE_MOCKS=true`, `client.js` devuelve datos simulados con la forma exacta del contrato de esta spec (incluidos los errores `400`, `401`, `403`, `404` y `409`), sin dependencias nuevas.
- 🔒 Los mocks no contienen contraseñas reales; los usuarios de prueba se documentan en `src/api/mocks/`.

### REQ-FE-10 [O] Catálogo por pestañas
- Dada una pestaña, entonces se piden y muestran sus productos (`GET /api/products?category=<slug>`) como tarjetas con imagen, nombre, precio y botón "Añadir al carrito".
- Dado un producto con `stock === 0`, entonces la tarjeta muestra "Agotado" y el botón está desactivado.
- Dada una categoría sin productos, entonces se muestra "No hay productos en esta sección".

### REQ-FE-11 [O] Detalle de producto
- `/productos/:id` muestra imagen, nombre, categoría, descripción, precio, stock disponible y un selector de cantidad (1 hasta `min(stock, 10)`).
- Dado un `404`, entonces se muestra "Producto no encontrado" con enlace al catálogo.

### REQ-FE-12 [O] Carrito en el navegador
- El carrito se guarda en `localStorage` (clave `cart`) como `[{ productId, quantity }]` y sobrevive a recargar y a cerrar sesión.
- Añadir un producto que ya está suma la cantidad; la cantidad por línea va de 1 a 10 y nunca supera el stock conocido.
- En `/carrito` se puede cambiar la cantidad y quitar líneas; se muestran subtotales y total.
- Dado un carrito vacío, entonces se muestra "Tu carrito está vacío" y no aparece el botón de pagar.
- 🔒 El carrito guarda solo ids y cantidades: precios y nombres se vuelven a pedir a la API para pintarlo (nunca se confía en un precio guardado en el navegador).

### REQ-FE-13 [O] Pago simulado y Mis pedidos
- 🔒 El botón dice "Pagar (simulado)" y **no existe ningún campo de tarjeta, IBAN ni otro dato de pago**.
- Dado un visitante sin sesión, cuando pulsa pagar, entonces va a `/login` y al volver sigue en `/carrito` con su carrito.
- Dado un usuario con sesión, cuando paga, entonces se envía `POST /api/orders` con `{ items: [{ productId, quantity }] }` (sin precios); con `201` se vacía el carrito y se va a `/pedidos` con un mensaje de confirmación.
- Dado un `409` (sin stock), entonces se muestra el mensaje y el carrito no se vacía.
- `/pedidos` lista los pedidos del usuario (fecha, estado, líneas y total); sin pedidos, "Todavía no has hecho ningún pedido".

### REQ-FE-14 [O] Dinero y fechas
- Los importes llegan en céntimos y se muestran con `Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' })` desde `src/utils/money.js` (por ejemplo `5999` → `59,99 €`).
- Las fechas ISO se muestran en formato local `es-ES`.

### REQ-FE-15 [O] Tests del frontend (TDD)
- Tests con **Vitest** + **React Testing Library** (jsdom); `npm test` en `frontend/` termina en verde.
- Cada requisito `[O]` de esta spec tiene al menos un test que cita su id en el nombre (por ejemplo `REQ-FE-12: añadir un producto repetido suma la cantidad`).
- Como mínimo se prueban: `utils/validation.js`, `utils/money.js`, `api/client.js` (cabecera, errores, `401`), el carrito, las rutas protegidas y los formularios de login, registro y producto.

### REQ-FE-16 [R] Usabilidad y accesibilidad
- Diseño responsive (se usa en móvil a partir de 360 px de ancho).
- Cada campo de formulario tiene su `<label>`; los errores se asocian al campo con `aria-describedby`; las imágenes tienen `alt`.

### REQ-FE-17 [X] Búsqueda en el catálogo
- Un campo de búsqueda filtra por nombre los productos de la pestaña actual (si el backend añade paginación/búsqueda en 04, se usa la de la API).
