# Plan técnico — Frontend (spec 05)

Spec de origen: [specs/05-frontend.md](../specs/05-frontend.md) (Aprobada 2026-12-07). Responsable: Alfredo.
Estado del plan: **Aprobado** (2026-12-07).

## 1. Arranque del proyecto

```
npm create vite@latest frontend -- --template react      # dentro de proyect/
cd frontend
npm install react-router-dom
npm install -D vitest jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event
```

- `package.json`: `"dev"`, `"build"`, `"preview"`, `"lint"` (los de la plantilla) y `"test": "vitest run"`, `"test:watch": "vitest"`.
- `vite.config.js`: bloque `test: { environment: 'jsdom', setupFiles: './src/test/setup.js', globals: true }`.
- `src/test/setup.js`: importa `@testing-library/jest-dom/vitest` y limpia `localStorage` tras cada test.
- `.env.example` (versionado): `VITE_API_URL=http://localhost:3000/api` y `VITE_USE_MOCKS=true`. `.env` real ignorado por el `.gitignore` de `proyect/`.
- ESLint: el de la plantilla, añadiendo `globals.vitest` para los archivos `*.test.jsx`.

## 2. Archivos

```
frontend/src/
├── main.jsx                  BrowserRouter + AuthProvider + CartProvider
├── App.jsx                   tabla de rutas (REQ-FE-02)
├── api/
│   ├── client.js             único fetch: base URL, Bearer, JSON, errores, 401, mocks   🔒
│   ├── auth.js               register, login, me
│   ├── products.js           list(category), get(id), create, update, remove
│   ├── categories.js         list
│   ├── orders.js             create(items), list
│   └── mocks/
│       ├── data.js           categorías, productos (los 3 tipos, alguno con stock 0), usuarios de prueba
│       └── handlers.js       (method, path, body, token) → { status, body } con el contrato de la spec
├── context/
│   ├── AuthContext.jsx       user, token, login, register, logout, carga inicial con /me  🔒
│   └── CartContext.jsx       items [{productId, quantity}] en localStorage 'cart'
├── components/
│   ├── Navbar.jsx  CategoryTabs.jsx  ProductCard.jsx  ProductForm.jsx  QuantitySelect.jsx
│   ├── ProtectedRoute.jsx  AdminRoute.jsx                                                🔒
│   ├── Loading.jsx  ErrorMessage.jsx  FieldError.jsx  ProductImage.jsx (solo https)      🔒
├── pages/
│   ├── Catalog.jsx  ProductDetail.jsx  Cart.jsx  Orders.jsx
│   ├── Login.jsx  Register.jsx  AdminProducts.jsx  NotFound.jsx
├── hooks/useRequest.js       { data, loading, error, run } para REQ-FE-08
├── utils/
│   ├── validation.js         validateRegister, validateLogin, validateProduct            🔒
│   └── money.js              formatCents, eurosToCents, formatDate
├── assets/                   imagen por defecto de cada categoría
└── styles/                   index.css (variables, layout) + un CSS por página/componente
```

### Decisiones

- **`client.js`** expone `request(method, path, body?)`. Lanza `ApiError { status, message, details }`. Sin conexión → `ApiError(0, 'No se pudo conectar con el servidor')`. Ante `401` con token: borra la sesión y emite el evento `auth:logout` (AuthContext lo escucha y navega a `/login`), así el cliente no depende de React Router.
- **Mocks**: si `import.meta.env.VITE_USE_MOCKS === 'true'`, `request` llama a `handlers.js` en vez de `fetch`, con un pequeño retardo para ver los estados de carga. El token de mock es un texto opaco (`mock-token-<id>`), no un JWT.
- **Carrito**: el contexto guarda solo `{productId, quantity}`; `Cart.jsx` pide cada producto con `products.get(id)` para precio, nombre y stock (REQ-FE-12 🔒). Si un producto devuelve 404, se quita del carrito avisando.
- **Volver tras el login**: `ProtectedRoute` redirige a `/login` con `state.from`; `Login` navega a `from` o a `/`.
- **Precio en el formulario**: el usuario escribe euros (`"59,99"` o `"59.99"`); `eurosToCents` lo pasa a entero sin coma flotante (partiendo el texto, no multiplicando por 100).
- Nada de `dangerouslySetInnerHTML` (se comprobará con ESLint `react/no-danger` y con `grep` en la revisión).

## 3. Tests por requisito (se escriben antes que el código)

| Requisito | Archivo de test | Casos |
|---|---|---|
| REQ-FE-01 | `src/config.test.js` | `VITE_API_URL` se usa como base de las peticiones |
| REQ-FE-02 | `App.test.jsx` | cada ruta pinta su página; ruta desconocida → 404; `/catalogo/xxx` → 404; navbar según sesión y rol |
| REQ-FE-03 | `components/ProtectedRoute.test.jsx` | sin token → `/login` y vuelve a la ruta pedida; customer en `/admin` → `/`; admin entra; `401` en una petición → sesión borrada y `/login` |
| REQ-FE-04 | `pages/Login.test.jsx`, `pages/Register.test.jsx`, `context/AuthContext.test.jsx` | login correcto guarda token; `401` → "Credenciales inválidas"; registro → login automático; `409` junto a email; logout borra sesión pero no carrito; `/me` al arrancar y `401` borra sesión |
| REQ-FE-05 | `api/client.test.js` | añade `Authorization: Bearer` si hay token y no si no hay; `ProductImage` ignora `http://` y `javascript:` |
| REQ-FE-06 | `utils/validation.test.js`, formularios | cada regla de contraseña con su mensaje; email; campos de producto; no se llama a la API con errores; `details` del backend junto al campo |
| REQ-FE-07 | `pages/AdminProducts.test.jsx` | lista; crear (euros → céntimos); editar; borrar con confirmación (cancelar no borra); `409` mantiene el producto |
| REQ-FE-08 | `hooks/useRequest.test.jsx`, `components/ErrorMessage.test.jsx` | loading visible; `error.message` del backend; sin conexión → mensaje genérico; botón desactivado durante el envío |
| REQ-FE-09 | `api/mocks/handlers.test.js` | cada endpoint del contrato devuelve la forma esperada; errores `400/401/403/404/409` con formato REQ-API-04 |
| REQ-FE-10 | `pages/Catalog.test.jsx` | pide la categoría de la URL; tarjetas con precio formateado; stock 0 → "Agotado" y botón desactivado; vacío → mensaje |
| REQ-FE-11 | `pages/ProductDetail.test.jsx` | muestra datos; selector 1..min(stock,10); `404` → "Producto no encontrado" |
| REQ-FE-12 | `context/CartContext.test.jsx`, `pages/Cart.test.jsx` | persiste en `localStorage`; repetido suma; límites 1–10 y stock; quitar línea; total; vacío sin botón de pagar; precios vienen de la API, no del almacenamiento |
| REQ-FE-13 | `pages/Cart.test.jsx`, `pages/Orders.test.jsx` | sin sesión → `/login` y vuelve a `/carrito`; body solo `{productId, quantity}`; `201` vacía y va a `/pedidos`; `409` no vacía; no hay inputs de pago; lista de pedidos y vacío |
| REQ-FE-14 | `utils/money.test.js` | `5999` → `59,99 €`; `eurosToCents('59,99')` → `5999`; fecha ISO → formato es-ES |
| REQ-FE-15 | — | se cumple con todo lo anterior: `grep -r "REQ-FE-" src` cubre todos los `[O]` |
| REQ-FE-16 [R] | dentro de los tests de formularios | los campos se encuentran con `getByLabelText`; error enlazado con `aria-describedby` |

Los tests de páginas trabajan con los mocks (`VITE_USE_MOCKS=true` en el entorno de Vitest) o con `vi.mock` de `api/*` cuando hace falta forzar un error concreto.

## 4. Orden de trabajo (ciclos rojo → verde)

Cada fila es un par de commits `test(fe): REQ-… (rojo)` → `feat(fe): REQ-…`.

1. **Base**: scaffold Vite, Vitest, ESLint, `.env.example` (commit `chore(fe)`), y REQ-FE-14 `money.js`.
2. **Cliente y mocks**: REQ-FE-05 y 08 (`client.js`, `useRequest`), REQ-FE-09 (mocks).
3. **Auth** (hito a): REQ-FE-06 (validación de registro), REQ-FE-04 (AuthContext, Login, Register), REQ-FE-03 (rutas protegidas).
4. **Catálogo**: REQ-FE-02 (rutas, navbar, 404), REQ-FE-10, REQ-FE-11.
5. **Admin** (hito b): REQ-FE-06 (producto), REQ-FE-07.
6. **Carrito y pedidos** (hito c): REQ-FE-12, REQ-FE-13.
7. **Estilos y accesibilidad**: CSS responsive, REQ-FE-16.
8. **Integración** con la API real de Argimiro en cada hito (`VITE_USE_MOCKS=false`) y ajuste del contrato a las specs 04/06 cuando se aprueben.

## 5. Riesgos

- **Contrato provisional**: si las specs 04 y 06 cambian formas (por ejemplo `category` como objeto), solo se tocan `mocks/` y `api/*.js`; las páginas no dependen de la forma cruda.
- **Token en `localStorage`**: decisión ya aprobada; la mitigación es REQ-FE-05 (sin `dangerouslySetInnerHTML`, imágenes solo `https`).
- **CRLF en Windows**: añadir `.gitattributes` con `* text=auto eol=lf` si ESLint/Prettier dan guerra.
