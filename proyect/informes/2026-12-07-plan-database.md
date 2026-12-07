# Plan: capa de base de datos (backend)

> Autor: arquitecto · Fecha: 2026-12-07 · Estado: **pendiente de aprobación**
> Specs: [03-database](../specs/03-database.md) (REQ-DB-01..08), [00-general](../specs/00-general.md) (REQ-GEN-02/03/07), [01-auth](../specs/01-auth.md) (REQ-AUTH-02/03), [04-catalogo](../specs/04-catalogo.md), [06-pedidos](../specs/06-pedidos.md). Arquitectura: [docs/arquitectura.md](../docs/arquitectura.md) §3–4.
> Alcance: solo la base de datos y lo mínimo del arranque de `backend/` que necesita. Express, rutas, controladores y modelos quedan para los planes de backend, auth, catálogo y pedidos.

## 0. Resumen de decisiones

| # | Decisión | Por qué |
|---|---|---|
| D1 | **Una sola variable `DATABASE_URL`** (no `DB_HOST`/`DB_USER`... del ejercicio 06) | Lo exige REQ-DB-01, una spec aprobada que manda sobre la costumbre del ejercicio. Con una sola variable, cambiar de BD de desarrollo a BD de tests es cambiar un valor en `.env.test`. `pg` la acepta directamente con `connectionString` [N1]. |
| D2 | **Postgres 17 nativo como opción principal**, Docker como alternativa | REQ-GEN-06 habla de "un ordenador limpio con Node y PostgreSQL", y el equipo ya lo tiene instalado. Docker queda en una nota del README. |
| D3 | **Dos BD: `tienda_dev` y `tienda_test`, con un rol propio `tienda_app`** que no es superusuario | Mínimo privilegio. Además, el nombre `*_test` sirve de guarda: los tests se niegan a correr si la BD no termina en `_test`. |
| D4 | Las restricciones llevan **nombre explícito** (`CONSTRAINT users_email_key ...`) | Así el `errorHandler` y los tests pueden mapear `err.code` + `err.constraint` a un código HTTP (409...) de forma estable [P1][P2]. |
| D5 | **Email: `UNIQUE (email)` + `CHECK (email = lower(btrim(email)))`** | El `UNIQUE` de Postgres distingue mayúsculas. Si la BD solo admite emails normalizados, el `UNIQUE` normal ya no distingue mayúsculas de hecho, sin índices de expresión, y la BD rechaza `Ana@x.com` aunque la API fallara (REQ-DB-03). **Requiere añadir una línea a la spec 03 (§2).** |
| D6 | **`updated_at` se fija en el `UPDATE` del modelo** (`updated_at = now()`), sin trigger | Es lo más simple y fácil de explicar en la exposición: no hace falta una función plpgsql. Además, descontar stock al pagar no cambiaría `updatedAt`, y ese campo queda como "última edición del admin". El test es del plan de catálogo (REQ-CAT-05). Alternativa descartada: un trigger `BEFORE UPDATE`, más robusto pero con más piezas. |
| D7 | **Runner de migraciones propio** (~60 líneas), con una transacción por archivo | Sin dependencias. El DDL de Postgres es transaccional, así que una migración que falla no deja nada a medias [P5]. |
| D8 | **Seed idempotente sin borrar nada**: el admin se crea o se actualiza (upsert) y los productos solo se insertan si `products` está vacía | Se puede repetir sin perder pedidos y nunca hace `DROP`. |
| D9 | **`bcryptjs`** (JavaScript puro) para el hash del admin del seed | Hace falta un hash bcrypt (REQ-AUTH-03) y auth lo usará igualmente. Al no ser nativo, no compila con node-gyp en Windows ni en la máquina del profesor [N5]. Coste **12** (la spec pide ≥ 10; OWASP pide ≥ 10 [O1]). |
| D10 | **Reglas de contraseña compartidas en `schemas/userFields.js` con Zod** | El seed y el registro (REQ-AUTH-01/02) usan la misma regla. Eso obliga a instalar `zod` ya, aunque iba a hacer falta igualmente (REQ-API-05). |
| D11 | **Los tests limpian la BD con `TRUNCATE ... RESTART IDENTITY`, no con transacciones** | La app usa el pool (otras conexiones) y el código de pedidos hace su propio `BEGIN`/`COMMIT`, así que envolver cada test en una transacción no aísla nada. `categories` y `schema_migrations` no se tocan. |
| D12 | **REQ-DB-08: aquí solo `db/transaction.js` (`withTransaction`) y el CHECK de stock.** El `UPDATE ... AND stock >= $1`, el `409` y el test de concurrencia van al plan de pedidos | Ese SQL vive en el modelo de pedidos: probarlo aquí con SQL suelto sería probar código que no es el de producción. |
| D13 | `npm test` ejecuta los archivos **de uno en uno** (`--test-concurrency=1`) | Por defecto `node --test` ejecuta varios archivos en paralelo [N3], y todos comparten la misma BD de tests. |

## 1. Archivos que crea este plan

```
proyect/backend/
├── package.json              scripts migrate, seed, pretest, test, lint
├── package-lock.json
├── .nvmrc                    24
├── eslint.config.js          incluye la regla anti-SQL interpolado (REQ-DB-05)
├── .env.example              versionado, valores falsos
├── .env.test.example         versionado, valores falsos
├── config/env.js             parseDbEnv(): valida NODE_ENV y DATABASE_URL [SEGURIDAD]
├── schemas/userFields.js     emailSchema, passwordSchema (REQ-AUTH-02) [SEGURIDAD]
├── db/
│   ├── pool.js               Pool único + listener 'error' [SEGURIDAD]
│   ├── transaction.js        withTransaction(fn) [SEGURIDAD]
│   ├── pgErrors.js           constantes de códigos SQLSTATE y nombres de restricciones
│   ├── migrator.js           runMigrations(pool, { dir }) (función testeable) [SEGURIDAD]
│   ├── migrate.js            CLI: npm run migrate
│   ├── seeder.js             seedDatabase(pool, { adminEmail, adminPassword }) [SEGURIDAD]
│   ├── seed.js               CLI: npm run seed [SEGURIDAD]
│   └── migrations/
│       ├── 001_create_users.sql
│       ├── 002_create_categories.sql
│       ├── 003_create_products.sql
│       └── 004_create_orders.sql
└── tests/
    ├── helpers/db.js         resetDb() con guarda *_test
    ├── fixtures/migrations-ok/    001_fixture_a.sql, 002_fixture_b.sql
    ├── fixtures/migrations-bad/   001_fixture_ok.sql, 002_fixture_broken.sql
    ├── db/env.test.js
    ├── db/noSqlInterpolation.test.js
    ├── db/migrate.test.js
    ├── db/schema.test.js
    ├── db/constraints.test.js
    ├── db/transaction.test.js
    ├── db/seed.test.js
    └── schemas/userFields.test.js
```

**Por qué hay dos archivos para migrar y dos para el seed.** `migrate.js` y `seed.js` solo leen el entorno, llaman a la función, imprimen un resumen y cierran el pool. La lógica está en `migrator.js` y `seeder.js` para poder importarla en los tests sin efectos secundarios. Se descarta `import.meta.main` porque en Node 24 todavía es "Early development" (estabilidad 1.0) [N4].

## 2. Cambios de spec necesarios (aprobar ANTES del paso 1, por SDD)

1. **03-database, tabla `users`**: añadir `CHECK (email = lower(btrim(email)))` (D5).
2. **03-database, REQ-DB-06** (o REQ-GEN-03): "El nombre de la BD de tests termina en `_test`; si no, los tests y `config/env.js` con `NODE_ENV=test` se niegan a arrancar."
3. **01-auth, REQ-AUTH-02**: "máximo 72 caracteres **y 72 bytes en UTF-8**". bcrypt solo usa los primeros 72 bytes [O1], y una `ñ` ocupa 2. El mensaje para el usuario sigue siendo "como máximo 72 caracteres". Hay que avisar al compañero (REQ-FE-06).
4. (Informativo, no cambia ningún comportamiento) Nota en la spec 03: las restricciones llevan nombre explícito, según la tabla de la §4.5.

## 3. Arranque de `backend/` (solo lo que necesita la BD)

### 3.1 `package.json`

```json
{
  "name": "tienda-backend",
  "private": true,
  "type": "module",
  "engines": { "node": ">=24" },
  "scripts": {
    "migrate": "node --env-file=.env db/migrate.js",
    "seed": "node --env-file=.env db/seed.js",
    "pretest": "node --env-file=.env.test db/migrate.js",
    "test": "node --env-file=.env.test --test --test-concurrency=1 \"tests/**/*.test.js\"",
    "lint": "eslint ."
  },
  "dependencies": { "pg": "^8", "zod": "^4", "bcryptjs": "^3" },
  "devDependencies": { "eslint": "^9", "@eslint/js": "^9", "globals": "^16" }
}
```

- Se instala con `npm install pg zod bcryptjs` y `npm install -D eslint @eslint/js globals`, y se versiona el `package-lock.json`. Express, jsonwebtoken, etc. los añaden sus planes.
- `pretest` migra la BD de tests antes de cada `npm test`. Es idempotente, así que no hay que acordarse de hacerlo a mano.
- El patrón entre comillas lo expande el propio Node (admite globs desde v21), así que funciona igual en cmd/PowerShell [N3].
- **Ojo con `--env-file`**: si una variable ya existe en el entorno del shell, **gana la del shell** [N2]. Por eso hay una guarda doble en §5.3.

### 3.2 `eslint.config.js`

La misma base que el ejercicio 06 (`js/recommended` + `globals.node`), más una regla que hace que el linter rechace consultas interpoladas (refuerza REQ-DB-05):

```js
{
  files: ['**/*.js'],
  rules: {
    'no-restricted-syntax': ['error', {
      selector: "CallExpression[callee.property.name='query'] > TemplateLiteral[expressions.length>0]",
      message: 'REQ-DB-05: usa parámetros $1, $2... nunca ${} dentro del SQL',
    }],
  },
}
```

### 3.3 `.env.example` (versionado)

```dotenv
# Copiar a .env y poner valores reales. El .env NO se sube (está en .gitignore).
NODE_ENV=development
# postgres://USUARIO:CLAVE@HOST:PUERTO/BD. Si la clave lleva símbolos (@ : / # ?), codifícalos en %XX
DATABASE_URL=postgres://tienda_app:cambia-esta-clave@localhost:5432/tienda_dev
# Solo los usa "npm run seed". La contraseña de ejemplo NO cumple REQ-AUTH-02 a propósito:
# el seed se negará hasta que pongas una propia.
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=cambia-esto
```

(`PORT`, `JWT_SECRET`, `JWT_EXPIRES_IN` y `CORS_ORIGIN` los añade el plan del backend.)

### 3.4 `.env.test.example` (versionado)

```dotenv
NODE_ENV=test
# DEBE apuntar a una BD cuyo nombre termine en _test (los tests se niegan si no)
DATABASE_URL=postgres://tienda_app:cambia-esta-clave@localhost:5432/tienda_test
```

El `.gitignore` de `proyect/` ya ignora `.env` y `.env.*` y deja pasar `.env.example` y `.env.*.example`. Hay que comprobarlo con `git status` antes del primer commit.

### 3.5 `config/env.js`: validación del entorno

- Exporta una **función pura** `parseDbEnv(env = process.env)` que devuelve `{ nodeEnv, databaseUrl, databaseName }` o lanza un `Error`. Es pura para poder probarla con objetos falsos, sin tocar `process.env`.
- Reglas:
  - `NODE_ENV` es obligatoria y vale `development`, `test` o `production`.
  - `DATABASE_URL` es obligatoria. Se valida con `URL.canParse()` (no con `new URL()` dentro de un try): el `TypeError` de `new URL` guarda la entrada en `err.input`, y un `console.error(err)` imprimiría la contraseña. El protocolo debe ser `postgres:` o `postgresql:`, y el nombre de BD (el `pathname`) no puede estar vacío.
  - Si `NODE_ENV === 'test'`, `databaseName` **debe terminar en `_test`** (REQ-GEN-03, REQ-DB-06).
- Los errores se juntan y se lanza **uno solo**, que nombra las variables pero nunca sus valores. Por ejemplo: `Configuración inválida: falta DATABASE_URL; NODE_ENV debe ser development, test o production`. Sin `cause` (que podría arrastrar el valor).
- `ADMIN_EMAIL` y `ADMIN_PASSWORD` **no** se validan aquí: solo las necesita el seed (§7), y el servidor no debe exigirlas.
- El plan del backend ampliará este archivo con `parseServerEnv()` (puerto, JWT, CORS), siguiendo el mismo patrón.

## 4. Las cuatro migraciones (DDL exacto)

Reglas comunes:

- Los archivos **no** llevan `BEGIN`/`COMMIT`: la transacción la abre el runner.
- Cada restricción va con nombre explícito.
- Ninguna migración ya aplicada se edita nunca: si hay que cambiar algo, se crea `005_...`.
- Se mantiene `SERIAL` porque lo dice la spec, aunque Postgres hoy recomienda `GENERATED ... AS IDENTITY`.

### 4.1 `001_create_users.sql`

```sql
CREATE TABLE users (
  id            SERIAL       PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role          VARCHAR(20)  NOT NULL DEFAULT 'customer',
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  CONSTRAINT users_email_key              UNIQUE (email),
  CONSTRAINT users_email_normalized_check CHECK (email = lower(btrim(email))),
  CONSTRAINT users_role_check             CHECK (role IN ('customer', 'admin'))
);
```

### 4.2 `002_create_categories.sql`

```sql
CREATE TABLE categories (
  id   SERIAL       PRIMARY KEY,
  slug VARCHAR(50)  NOT NULL,
  name VARCHAR(100) NOT NULL,
  CONSTRAINT categories_slug_key UNIQUE (slug)
);

-- Tres INSERT separados: garantizan ids 1, 2, 3 en este orden (REQ-CAT-01 ordena por id).
INSERT INTO categories (slug, name) VALUES ('videojuegos', 'Videojuegos');
INSERT INTO categories (slug, name) VALUES ('consolas', 'Consolas');
INSERT INTO categories (slug, name) VALUES ('componentes-pc', 'Componentes de PC');
```

### 4.3 `003_create_products.sql`

```sql
CREATE TABLE products (
  id          SERIAL       PRIMARY KEY,
  category_id INTEGER      NOT NULL,
  name        VARCHAR(150) NOT NULL,
  description TEXT         NOT NULL,
  price_cents INTEGER      NOT NULL,
  stock       INTEGER      NOT NULL,
  image_url   VARCHAR(500),
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
  CONSTRAINT products_category_id_fkey
    FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE RESTRICT,
  CONSTRAINT products_price_cents_check CHECK (price_cents > 0 AND price_cents <= 1000000),
  CONSTRAINT products_stock_check       CHECK (stock >= 0)
);

-- REQ-DB-07: Postgres NO crea índices en las columnas que tienen una FK [P3].
CREATE INDEX products_category_id_idx ON products (category_id);
```

### 4.4 `004_create_orders.sql`

```sql
CREATE TABLE orders (
  id         SERIAL      PRIMARY KEY,
  user_id    INTEGER     NOT NULL,
  status     VARCHAR(20) NOT NULL DEFAULT 'paid',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT orders_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT orders_status_check CHECK (status IN ('paid', 'cancelled'))
);
CREATE INDEX orders_user_id_idx ON orders (user_id);

CREATE TABLE order_items (
  order_id         INTEGER NOT NULL,
  product_id       INTEGER NOT NULL,
  quantity         INTEGER NOT NULL,
  unit_price_cents INTEGER NOT NULL,
  CONSTRAINT order_items_pkey PRIMARY KEY (order_id, product_id),
  CONSTRAINT order_items_order_id_fkey
    FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE,
  CONSTRAINT order_items_product_id_fkey
    FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE RESTRICT,
  CONSTRAINT order_items_quantity_check         CHECK (quantity BETWEEN 1 AND 10),
  CONSTRAINT order_items_unit_price_cents_check CHECK (unit_price_cents > 0)
);
-- La PK (order_id, product_id) ya sirve para buscar por order_id; por product_id hace falta otro índice.
CREATE INDEX order_items_product_id_idx ON order_items (product_id);
```

Detalles:

- No hay columna de total (3FN, REQ-DB-02) ni ningún dato de pago (REQ-ORD-07).
- `RESTRICT` falla en el momento, con SQLSTATE `23503` [P3].

### 4.5 Mapa restricción → error (lo usarán `errorHandler` y los modelos)

`db/pgErrors.js` exporta los códigos SQLSTATE [P1]: `UNIQUE_VIOLATION: '23505'`, `FOREIGN_KEY_VIOLATION: '23503'`, `CHECK_VIOLATION: '23514'` y `NOT_NULL_VIOLATION: '23502'`, más los nombres de restricción que la app trata. `pg` los expone en `err.code` y `err.constraint` (y `err.column` en NOT NULL) [P2][N6].

| `code` + `constraint` | Cuándo | HTTP |
|---|---|---|
| `23505` `users_email_key` | Registro con email repetido, incluida una carrera entre dos registros a la vez | **409** (REQ-AUTH-01) |
| `23503` `order_items_product_id_fkey` en `DELETE FROM products` | Producto con ventas | **409** (REQ-DB-03, REQ-CAT-06) |
| `23514` `products_stock_check` | Última red de seguridad del stock (no debería pasar con el UPDATE condicional) | 409 en pedidos |
| Cualquier otra violación (`23514`, `23502`, `23503` de `products_category_id_fkey`...) | Significa que Zod dejó pasar algo: es un bug | **500** genérico; se registra solo `code` + `constraint`, nunca `err.detail` (contiene los valores, por ejemplo el email) |

## 5. Bases de datos de desarrollo y de tests

### 5.1 Opción principal: Postgres 17 nativo (comandos para el README, PowerShell)

```powershell
& "C:\Program Files\PostgreSQL\17\bin\psql.exe" -U postgres -h localhost
```

```sql
CREATE ROLE tienda_app LOGIN;
\password tienda_app
CREATE DATABASE tienda_dev  OWNER tienda_app ENCODING 'UTF8' TEMPLATE template0;
CREATE DATABASE tienda_test OWNER tienda_app ENCODING 'UTF8' TEMPLATE template0;
\q
```

Después:

```powershell
cd proyect/backend
copy .env.example .env
copy .env.test.example .env.test
# editar la clave en los dos archivos y ADMIN_PASSWORD en .env
npm install
npm run migrate
npm run seed
npm test
```

Por qué así:

- `\password` pide la clave sin que quede en el historial de psql ni en el log del servidor; `CREATE ROLE ... PASSWORD '...'` sí puede quedar registrado [P7].
- `tienda_app` no es superusuario. Como dueño de las dos BD, puede crear tablas en `public`, que desde PG 15 solo admite `CREATE` para el dueño de la BD [P8], y hacer `TRUNCATE`.
- `ENCODING 'UTF8' TEMPLATE template0` da la misma codificación en cualquier máquina. En Windows, UTF-8 funciona con cualquier locale [P9].
- Se recomienda una clave solo con letras y números: así no hay que codificar caracteres en `DATABASE_URL`.

### 5.2 Alternativa: Docker (nota breve en el README)

```powershell
docker run --name tienda-db -e POSTGRES_USER=tienda_app -e POSTGRES_PASSWORD=<tu-clave> -e POSTGRES_DB=tienda_dev -p 5433:5432 -v tienda-pgdata:/var/lib/postgresql/data -d postgres:17
docker exec tienda-db createdb -U tienda_app tienda_test
```

Se usa el puerto **5433** para no chocar con el Postgres nativo, así que en los `.env` va `localhost:5433`. La imagen se fija en `postgres:17` [D1].

### 5.3 Cómo se garantiza que los tests nunca tocan `tienda_dev` (REQ-GEN-03, REQ-DB-06)

1. `npm test` carga **solo** `.env.test` (que trae `NODE_ENV=test`).
2. `config/env.js`: con `NODE_ENV=test`, si el nombre de la BD no termina en `_test`, el proceso termina antes de conectar.
3. `tests/helpers/db.js` (`resetDb`) pregunta **al servidor** con `SELECT current_database()` y se niega a hacer `TRUNCATE` si no termina en `_test` o si `NODE_ENV !== 'test'`. Cubre los casos en que `--env-file` no gana: una variable ya puesta en el shell [N2], o las variables `PG*` que `pg` usa como respaldo [N1].

## 6. Runner de migraciones (`db/migrator.js` + `db/migrate.js`)

`runMigrations(pool, { dir = <db/migrations> } = {})` devuelve `{ applied: string[] }`:

1. `CREATE TABLE IF NOT EXISTS schema_migrations (version VARCHAR(255) PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())`.
2. Lee el directorio y filtra con `/^\d{3}_[a-z0-9_]+\.sql$/`. Ordena por nombre (el prefijo con ceros a la izquierda da el orden). La versión es el nombre sin `.sql`.
3. `SELECT version FROM schema_migrations` para saber cuáles faltan.
4. Para cada migración pendiente, en orden, usa `withTransaction`:
   - `client.query(sql)`. El texto sale del archivo y la llamada no lleva parámetros, así que va por el protocolo simple, que admite varias sentencias. Con parámetros (protocolo extendido) solo se admite una [P4].
   - Se quita un BOM inicial (`\uFEFF`) si lo hay: algunos editores de Windows lo añaden y Postgres da error de sintaxis.
   - `INSERT INTO schema_migrations (version) VALUES ($1)`.
   - `COMMIT`.
5. **Si una migración falla**: `ROLLBACK` (el DDL de Postgres es transaccional [P5]), se para (no se aplican las siguientes) y se relanza un error con el nombre del archivo y `err.message` de Postgres. Las migraciones anteriores ya aplicadas se quedan.

CLI `migrate.js`:

- Imprime `Aplicada 001_create_users` por cada migración aplicada, o `No hay migraciones pendientes`.
- Si algo falla, imprime `Error en la migración 00X_...: <mensaje>` y sale con `process.exitCode = 1`.
- `finally { await pool.end() }`.
- **Nunca imprime `DATABASE_URL`.**

Sin cerrojo para ejecuciones simultáneas (simplicidad): si dos `migrate` coinciden, el segundo falla por la PK de `schema_migrations` o por `CREATE TABLE`, y su transacción se deshace. Es un fallo seguro.

## 7. Seed (`db/seeder.js` + `db/seed.js`)

`seedDatabase(pool, { adminEmail, adminPassword })` devuelve `{ productsInserted, adminCreated }`:

1. **Valida antes de conectar**:
   - `emailSchema` (`z.email()`, máx. 255, `trim` + minúsculas).
   - `passwordSchema` (REQ-AUTH-02).
   - Si algo falla, lanza un `Error('ADMIN_PASSWORD no cumple REQ-AUTH-02: Debe tener al menos una mayúscula; ...')` construido **solo con `issue.message`**, nunca con `issue.input`, el valor ni `JSON.stringify(issues)`. No toca la BD.
2. Calcula el hash con `bcryptjs.hash(password, 12)`.
3. Todo lo demás va en **una transacción** (`withTransaction`):
   - Admin:
     ```sql
     INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, 'admin')
     ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, role = 'admin'
     ```
     Es idempotente y sirve para rotar la contraseña. Si ya existía un cliente con ese email, pasa a ser admin y su contraseña cambia; el README lo documenta.
   - Productos: solo si `SELECT count(*) FROM products` da 0. Cada uno se inserta con una consulta parametrizada aunque los datos sean fijos, por coherencia con REQ-DB-05:
     ```sql
     INSERT INTO products (category_id, name, description, price_cents, stock, image_url)
     SELECT id, $2, $3, $4, $5, NULL FROM categories WHERE slug = $1
     ```
   - Datos: 4 productos ficticios por categoría (12 en total), sin marcas reales y con `image_url` a `NULL` (el frontend pone la imagen de la categoría). Al menos uno de ellos con `stock = 0`, para enseñar "Agotado" en la demo. Por ejemplo: "Crónicas de Vélmora" (videojuego, 4999), "Consola Nébula X" (34999), "Gráfica Vórtice 8G" (42999)...

CLI `seed.js`:

- Lee `ADMIN_EMAIL` y `ADMIN_PASSWORD` de `process.env`. Si falta alguna: `Falta ADMIN_EMAIL` o `Falta ADMIN_PASSWORD` y `exitCode = 1`.
- Si todo va bien, imprime `Seed OK: N productos insertados; admin listo`, **sin el email ni la contraseña**.
- `finally { await pool.end() }`.
- Las credenciales del admin para el compañero van en `SECRETOS-COMPANERO.md` (está en `.gitignore`).

## 8. `db/pool.js`, `db/transaction.js` y el helper de tests

**`db/pool.js`**:

- Llama a `parseDbEnv()`. Si falla, `console.error(error.message)` y `process.exit(1)`: falla al arrancar y sin valores.
- `export default new Pool({ connectionString: databaseUrl })`.
- `pool.on('error', (err) => console.error('Error inesperado en una conexión inactiva de PostgreSQL:', err.code ?? err.message))`. Sin este listener, el evento tumba el proceso [N1], y lo pide REQ-API-06.

**`db/transaction.js`**: `withTransaction(fn, { pool: p = pool } = {})` sigue el patrón de node-postgres [N7]:

- `const client = await p.connect()`, luego `BEGIN`, `const result = await fn(client)`, `COMMIT`, y devuelve `result`.
- `catch`: `ROLLBACK` y relanza el error original. Si el `ROLLBACK` también falla, `client.release(err)` para destruir esa conexión en vez de devolverla al pool.
- `finally`: `release()` si no se liberó ya.
- **Todas las consultas de la transacción deben usar `client`, nunca `pool.query`.** `pool.query` puede ir por otra conexión, fuera de la transacción [N7].

**`tests/helpers/db.js`**:

- `assertTestDb()`: comprueba `NODE_ENV === 'test'` y que `SELECT current_database()` termina en `_test`. Si no, lanza un error.
- `resetDb()`: `assertTestDb()` y después
  ```sql
  TRUNCATE order_items, orders, products, users RESTART IDENTITY
  ```
  - `RESTART IDENTITY` reinicia las secuencias de esas tablas [P6], así los ids son predecibles en los tests.
  - **Sin `CASCADE`, a propósito**: si mañana otra tabla referencia a estas, el `TRUNCATE` falla con un error claro en vez de vaciarla en silencio. Se listan las 4 tablas, así que no hace falta.
  - `categories` (ids 1–3, de la migración) y `schema_migrations` no se tocan.
- Cada archivo de test usa `beforeEach(resetDb)` y `after(() => pool.end())`. Cada archivo corre en su propio proceso, así que cada uno cierra su pool.

## 9. TDD: tests en orden (escribir primero, en rojo)

Nombres con el id del requisito, según `specs/README.md`.

**T1 `tests/db/env.test.js`**

1. `REQ-GEN-02: sin DATABASE_URL, parseDbEnv lanza un error que nombra DATABASE_URL`
2. `REQ-GEN-02: con una DATABASE_URL mal formada, el error no contiene el valor` (usar una URL falsa con la clave `ClaveFalsa123` y comprobar que no aparece en `message` ni en `String(err)`)
3. `REQ-GEN-02: sin NODE_ENV o con un valor desconocido, error que nombra NODE_ENV`
4. `REQ-GEN-03: con NODE_ENV=test y una BD que no termina en _test, error`
5. `REQ-GEN-03: con NODE_ENV=test y tienda_test, devuelve databaseName "tienda_test"`
6. `REQ-DB-06: la conexión de tests apunta a una BD *_test` (`SELECT current_database()` real)
7. `REQ-API-06: el pool tiene un listener de 'error'` (`pool.listenerCount('error') > 0`)

**T2 `tests/db/noSqlInterpolation.test.js`** (en verde desde el principio: es un guardián)

8. `REQ-DB-05: ningún archivo .js de backend/ tiene query(\` con \${`. Recorre `backend/` sin `node_modules/` ni el propio test, con una regex multilínea sobre `.query(` seguido de un template con `${`. La regex se construye con `new RegExp` para que el test no se detecte a sí mismo.
9. `REQ-DB-05: ningún .query( concatena strings con +` (regex `\.query\(\s*(['"\`]).*?\1\s*\+`)

**T3 `tests/db/transaction.test.js`**

10. `REQ-DB-08: withTransaction hace COMMIT y devuelve el resultado de fn`
11. `REQ-DB-08: si fn lanza, hace ROLLBACK (no queda nada) y relanza el mismo error`
12. `REQ-DB-08: tras 20 transacciones fallidas el pool no pierde conexiones` (`pool.totalCount <= max`, `pool.waitingCount === 0` y una consulta posterior responde)

**T4 `tests/db/migrate.test.js`** (empieza borrando las 5 tablas y `schema_migrations`)

13. `REQ-DB-04: en una BD vacía aplica 001..004 en orden y registra 4 versiones`
14. `REQ-DB-04: la segunda ejecución no aplica nada (idempotente)`
15. `REQ-DB-04: aplica los archivos en orden numérico` (fixture `migrations-ok`: la 002 depende de la tabla de la 001)
16. `REQ-DB-04: una migración que falla se deshace entera, no se registra, y las siguientes no se aplican` (fixture `migrations-bad`; limpiar las tablas y filas del fixture en `after`)
17. `REQ-DB-04: ignora los archivos que no siguen el patrón NNN_nombre.sql`

**T5 `tests/db/schema.test.js`**

18. `REQ-DB-02: existen users, categories, products, orders y order_items` (`information_schema.tables`)
19. `REQ-DB-02: orders no guarda el total` (ninguna columna `%total%`)
20. `REQ-DB-04: la migración 002 deja las 3 categorías con ids 1..3 en orden` (videojuegos, consolas, componentes-pc)
21. `REQ-DB-07: existen los índices de orders.user_id, products.category_id y order_items.product_id` (`pg_indexes`)
22. `REQ-ORD-07: ninguna tabla tiene columnas de tarjeta, IBAN o pago` (regex sobre `information_schema.columns`)

**T6 `tests/db/constraints.test.js`** (REQ-DB-03; cada test comprueba `err.code` **y** `err.constraint`)

23. `REQ-DB-03: users rechaza un email repetido (23505 users_email_key)`
24. `REQ-DB-03: users rechaza un email con mayúsculas o espacios (23514 users_email_normalized_check)`. Así el `UNIQUE` funciona sin distinguir mayúsculas.
25. `REQ-DB-03: users rechaza el rol "superadmin" y por defecto pone "customer"`
26. `REQ-DB-03: users rechaza name NULL (23502, column name)`
27. `REQ-DB-03: products rechaza price_cents 0 y 1000001 (products_price_cents_check)`
28. `REQ-DB-03: products rechaza stock -1 (products_stock_check)`. Es también la red de seguridad de REQ-DB-08.
29. `REQ-DB-03: products rechaza category_id inexistente (23503 products_category_id_fkey)`
30. `REQ-DB-03: no se puede borrar una categoría con productos (23503, RESTRICT)`
31. `REQ-DB-03: orders rechaza el status "shipped" y por defecto pone "paid"`
32. `REQ-DB-03: orders rechaza un user_id inexistente (23503 orders_user_id_fkey)`
33. `REQ-DB-03: order_items rechaza quantity 0 y 11, y unit_price_cents 0`
34. `REQ-DB-03: order_items rechaza el mismo producto dos veces en un pedido (23505 order_items_pkey)`
35. `REQ-DB-03: borrar un producto vendido falla con 23503 order_items_product_id_fkey`. Es la base del 409 de REQ-CAT-06.
36. `REQ-DB-03: borrar un usuario borra sus pedidos y sus líneas (CASCADE)`
37. `REQ-DB-03: borrar un pedido borra sus líneas (CASCADE)`

**T7 `tests/schemas/userFields.test.js`** (REQ-AUTH-02)

38. `REQ-AUTH-02: rechaza 7 caracteres con "Debe tener al menos 8 caracteres"`
39. `REQ-AUTH-02: rechaza 73 caracteres, y 72 caracteres que ocupan más de 72 bytes`
40. `REQ-AUTH-02: sin mayúscula, sin minúscula o sin número, el mensaje dice qué regla falla`
41. `REQ-AUTH-02: acepta "Secreta123"`
42. `REQ-AUTH-01: emailSchema normaliza " Ana@Example.COM " a "ana@example.com"`

**T8 `tests/db/seed.test.js`** (`beforeEach(resetDb)`; credenciales falsas pasadas como argumento)

43. `REQ-DB-04: el seed crea productos en las 3 categorías`
44. `REQ-DB-04: el seed crea el admin con role admin y email en minúsculas`
45. `REQ-AUTH-03: password_hash del admin es bcrypt ($2) y no es la contraseña` (`bcrypt.compare` da true)
46. `REQ-DB-04: el seed rechaza una ADMIN_PASSWORD débil, no crea el admin, y ni el error ni la consola contienen la contraseña` (capturar `console.log` y `console.error` con `t.mock.method`)
47. `REQ-DB-04: el seed es idempotente: dos ejecuciones dejan un solo admin y el mismo número de productos`
48. `REQ-DB-04: un email de admin no válido se rechaza sin tocar la BD`

**Se dejan para otros planes (con su id):**

- REQ-DB-08: UPDATE condicional, `409` y concurrencia → plan de pedidos (REQ-ORD-01/03). Allí, con dos clientes y `Promise.all` por la última unidad. En READ COMMITTED, el segundo `UPDATE` espera al bloqueo de la fila y vuelve a evaluar el `WHERE` [P10].
- REQ-DB-03 "la API responde 409" → plan de catálogo (REQ-CAT-06).
- `updated_at` → REQ-CAT-05.
- Inyección SQL con payloads → pentester.

## 10. Pasos para el programador (rama `feat/database`, commits pequeños)

| Paso | Archivos | Tests | Hecho cuando |
|---|---|---|---|
| 0. Specs | (el orquestador edita las specs 03 y 01 según §2) | — | El usuario lo aprueba |
| 1. Arranque | `package.json`, lock, `.nvmrc`, `eslint.config.js`, `.env.example`, `.env.test.example`; T2 | T2 (8–9) | `npm run lint` y `npm test` en verde (T2 pasa: no hay SQL). `git status` sin `.env`. Commit `chore(backend): arranque de la capa de BD` |
| 2. Entorno y pool | rojo: T1 → `test(db): REQ-GEN-02/03 entorno (rojo)`; verde: `config/env.js`, `db/pool.js`, `tests/helpers/db.js` | 1–7 | T1 en verde; con `NODE_ENV=test` y `tienda_dev`, el proceso sale con un mensaje sin la URL |
| 3. Transacciones | rojo: T3; verde: `db/transaction.js`, `db/pgErrors.js` | 10–12 | Verde + lint |
| 4. Runner | rojo: T4 (13, 14 fallan hasta el paso 5) + fixtures; verde: `migrator.js`, `migrate.js`, script `pretest` | 15–17 | `npm run migrate` sobre una BD vacía crea `schema_migrations` y repetirlo no hace nada |
| 5. Migraciones | rojo: T5 + T6; verde: `001`…`004` | 13–14, 18–37 | `npm test` en verde; `\d+ products` en psql muestra los nombres de la §4 |
| 6. Contraseña | rojo: T7; verde: `schemas/userFields.js` | 38–42 | Verde. Avisar al compañero de la regla exacta (regex y 72 bytes) |
| 7. Seed | rojo: T8; verde: `seeder.js`, `seed.js` | 43–48 | `npm run seed` dos veces sin error; con la clave de `.env.example` se niega sin imprimirla |
| 8. Docs | Sección de BD del README (§5.1 y §5.2), lo hace el `documentador` | — | Seguir el README desde cero en una BD nueva funciona sin pasos extra (REQ-GEN-06) |

Cada fase en rojo y en verde son dos commits, como pide CLAUDE.md. Antes de cada commit: `git status` y comprobar que no se cuela ningún `.env`.

## 11. Revisar a mano (archivos sensibles)

| Archivo | Por qué |
|---|---|
| `backend/.env.example`, `backend/.env.test.example` | Que no haya secretos reales; la `ADMIN_PASSWORD` de ejemplo debe ser inválida a propósito |
| `proyect/.gitignore` | Que siga ignorando `.env` y `.env.test` |
| `backend/config/env.js` | Fallo al arrancar sin mostrar valores; guarda `_test` |
| `backend/db/pool.js` | Conexión solo por entorno; listener `error`; no registra la URL |
| `backend/db/transaction.js` | `ROLLBACK` y liberación del cliente correctos |
| `backend/db/migrator.js`, `backend/db/migrate.js`, `backend/db/migrations/*.sql` | Restricciones, `ON DELETE` y el SQL en general |
| `backend/db/seeder.js`, `backend/db/seed.js` | Hash bcrypt, que nunca imprima la contraseña, el upsert del admin |
| `backend/schemas/userFields.js` | Reglas de contraseña y normalización del email |
| `backend/eslint.config.js` | La regla REQ-DB-05 sigue activa |
| `backend/tests/helpers/db.js` | La guarda impide hacer `TRUNCATE` sobre `tienda_dev` |

## 12. Riesgos

1. **Borrar la BD de desarrollo con los tests.** Lo cubre la guarda doble (§5.3) y los tests 4–6.
2. **Fugas de secretos**:
   - Por `err.input` de `URL`: se evita con `URL.canParse`.
   - Por `err.detail` de Postgres, que trae valores (emails): el `errorHandler` solo registra `code` y `constraint`.
   - Por imprimir `issues` de Zod en el seed.
   - Por escribir `CREATE ROLE ... PASSWORD` en psql: se usa `\password`.
3. **`--env-file` no sobrescribe variables del shell** [N2]. Si alguien tiene `DATABASE_URL` exportada, la usaría. Lo cubre la guarda `_test`; el README lo avisa.
4. **Tests en paralelo sobre una BD compartida**: fallos aleatorios. Se evita con `--test-concurrency=1`. Si algún día se quiere paralelizar, se necesita una BD por proceso.
5. **El tipo `bigint` llega como string**: `count(*)` y `SUM` devuelven `int8` y `pg` lo entrega como string [N8]. Hay que convertir con `::int` en SQL o con `Number()`. Para pedidos, `SUM(quantity * unit_price_cents)::int` cabe: 20 × 10 × 1.000.000 = 2·10⁸ < 2³¹.
6. **`now()` es la hora de inicio de la transacción** [P11]: todas las filas de una misma transacción tienen el mismo `created_at`. Para ordenar "de más nuevo a más antiguo" sin empates: `ORDER BY created_at DESC, id DESC`.
7. **Que el upsert del admin "secuestre" un email ya registrado como cliente.** Es el comportamiento buscado (controlado por quien tiene el `.env`), pero se documenta.
8. **Editar una migración ya aplicada.** El runner no guarda checksum (por simplicidad), así que el cambio no se aplicaría en las máquinas que ya migraron. La norma: nunca editar, crear `005_...`.
9. **`lower()` de Postgres frente a `toLowerCase()` de JS** con letras no ASCII. Riesgo bajo: `z.email()` ya restringe el formato. Si hubiera diferencia, el CHECK lo rechaza (500) y nunca se guarda un duplicado.

## 13. Preguntas abiertas para el usuario

1. ¿Apruebas los tres cambios de spec de la §2: CHECK del email, BD de tests `*_test` y 72 bytes?
2. ¿Coste de bcrypt **12** o el mínimo de la spec (**10**)? Con 12, los tests de auth serán algo más lentos con `bcryptjs`.
3. ¿Las reglas de mayúscula y minúscula con letras Unicode (`\p{Lu}`/`\p{Ll}`, así `Ñ` cuenta como mayúscula) o solo ASCII `[A-Z]`/`[a-z]`? El frontend tiene que usar exactamente la misma.
4. ¿Añadimos, como defensa extra para REQ-CAT-07, `CHECK (image_url IS NULL OR image_url LIKE 'https://%')`? Supondría otra línea en la spec 03.
5. ¿Te parece bien que el seed promueva a admin una cuenta de cliente que ya exista con `ADMIN_EMAIL` (y le cambie la contraseña)?

## Referencias

- [N1] node-postgres, "Connecting" (`connectionString`, variables `PG*`) y "Pool" (evento `error`): https://node-postgres.com/features/connecting · https://node-postgres.com/apis/pool
- [N2] Node.js 24, CLI `--env-file` ("the value from the environment takes precedence"; error si el archivo no existe): https://nodejs.org/docs/latest-v24.x/api/cli.html#--env-filefile
- [N3] Node.js 24, `--test-concurrency` (por defecto `os.availableParallelism() - 1`) y ejecutar tests desde la línea de comandos (patrones glob): https://nodejs.org/docs/latest-v24.x/api/cli.html#--test-concurrency · https://nodejs.org/docs/latest-v24.x/api/test.html#running-tests-from-the-command-line
- [N4] Node.js 24, `import.meta.main` (v24.2.0, estabilidad 1.0): https://nodejs.org/docs/latest-v24.x/api/esm.html
- [N5] bcrypt.js (JavaScript puro, ESM en la v3): https://github.com/dcodeIO/bcrypt.js
- [N6] Campos de `DatabaseError` en `pg` (`code`, `constraint`, `column`, `detail`): https://github.com/brianc/node-postgres/blob/master/packages/pg-protocol/src/messages.ts
- [N7] node-postgres, "Transactions" (usar el mismo cliente; no usar `pool.query` en una transacción): https://node-postgres.com/features/transactions
- [N8] pg-types (int8 se devuelve como string por defecto): https://github.com/brianc/node-pg-types
- [P1] PostgreSQL 17, códigos de error SQLSTATE: https://www.postgresql.org/docs/17/errcodes-appendix.html
- [P2] PostgreSQL 17, campos de error (nombre de la restricción): https://www.postgresql.org/docs/17/protocol-error-fields.html
- [P3] PostgreSQL 17, claves foráneas (sin índice automático en la columna que referencia; RESTRICT frente a NO ACTION): https://www.postgresql.org/docs/17/ddl-constraints.html#DDL-CONSTRAINTS-FK
- [P4] PostgreSQL 17, flujo del protocolo (varias sentencias en una consulta simple; Parse admite una sola): https://www.postgresql.org/docs/17/protocol-flow.html
- [P5] PostgreSQL wiki, DDL transaccional: https://wiki.postgresql.org/wiki/Transactional_DDL_in_PostgreSQL:_A_Competitive_Analysis
- [P6] PostgreSQL 17, `TRUNCATE` (`RESTART IDENTITY`, `CASCADE`): https://www.postgresql.org/docs/17/sql-truncate.html
- [P7] PostgreSQL 17, `CREATE ROLE` (aviso sobre contraseñas en claro y `\password`): https://www.postgresql.org/docs/17/sql-createrole.html
- [P8] PostgreSQL 17, el esquema public (privilegios desde PG 15): https://www.postgresql.org/docs/17/ddl-schemas.html#DDL-SCHEMAS-PUBLIC
- [P9] PostgreSQL 17, juegos de caracteres (UTF-8 con cualquier locale en Windows): https://www.postgresql.org/docs/17/multibyte.html
- [P10] PostgreSQL 17, aislamiento READ COMMITTED (UPDATE concurrente vuelve a evaluar el WHERE): https://www.postgresql.org/docs/17/transaction-iso.html#XACT-READ-COMMITTED
- [P11] PostgreSQL 17, hora actual (`now()` es la del inicio de la transacción): https://www.postgresql.org/docs/17/functions-datetime.html#FUNCTIONS-DATETIME-CURRENT
- [D1] Imagen oficial de Postgres en Docker: https://hub.docker.com/_/postgres
- [O1] OWASP, Password Storage Cheat Sheet (bcrypt: factor ≥ 10, límite de 72 bytes): https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
