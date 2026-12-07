// REQ-FE-09: simula la API con el contrato de las specs 01, 05 (y provisionalmente 04 y 06),
// incluidos los errores con el formato común { error: { message, details? } } (REQ-API-04).
// client.js la usa en lugar de fetch y recibe un Response normal.

import { db } from './data.js'

const DELAY_MS = import.meta.env.MODE === 'test' ? 0 : 300
const TOKEN_PREFIX = 'mock-token-'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// ---------- utilidades ----------

const json = (status, body) =>
  new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

const fail = (status, message, details) =>
  json(status, { error: details ? { message, details } : { message } })

const validationError = (details) => fail(400, 'Datos no válidos', details)

const publicUser = ({ id, name, email, role }) => ({ id, name, email, role })

const publicOrder = ({ user_id, ...order }) => ({
  ...structuredClone(order),
  total_cents: order.items.reduce((sum, item) => sum + item.quantity * item.unit_price_cents, 0),
})

function currentUser(headers) {
  const auth = headers?.Authorization ?? ''
  const match = /^Bearer (.+)$/.exec(auth)
  if (!match || !match[1].startsWith(TOKEN_PREFIX)) return null
  const id = Number(match[1].slice(TOKEN_PREFIX.length))
  return db.users.find((u) => u.id === id) ?? null
}

const isInt = (value) => Number.isInteger(value)

// ---------- validación (mismas reglas que el backend) ----------

function passwordProblem(password) {
  if (typeof password !== 'string' || password.length < 8) return 'La contraseña debe tener al menos 8 caracteres'
  if (password.length > 72) return 'La contraseña no puede tener más de 72 caracteres'
  if (!/[A-Z]/.test(password)) return 'La contraseña debe incluir una mayúscula'
  if (!/[a-z]/.test(password)) return 'La contraseña debe incluir una minúscula'
  if (!/\d/.test(password)) return 'La contraseña debe incluir un número'
  return null
}

function validateRegister(body) {
  const details = []
  if (typeof body?.name !== 'string' || !body.name.trim() || body.name.trim().length > 100) {
    details.push({ field: 'name', message: 'El nombre es obligatorio (máximo 100 caracteres)' })
  }
  if (typeof body?.email !== 'string' || !EMAIL_PATTERN.test(body.email.trim())) {
    details.push({ field: 'email', message: 'El email no es válido' })
  }
  const problem = passwordProblem(body?.password)
  if (problem) details.push({ field: 'password', message: problem })
  return details
}

function validateProduct(body) {
  const details = []
  if (!db.categories.some((c) => c.slug === body?.category)) {
    details.push({ field: 'category', message: 'La categoría no es válida' })
  }
  if (typeof body?.name !== 'string' || !body.name.trim() || body.name.trim().length > 120) {
    details.push({ field: 'name', message: 'El nombre es obligatorio (máximo 120 caracteres)' })
  }
  if (typeof body?.description !== 'string' || !body.description.trim()) {
    details.push({ field: 'description', message: 'La descripción es obligatoria' })
  }
  if (!isInt(body?.price_cents) || body.price_cents <= 0) {
    details.push({ field: 'price_cents', message: 'El precio debe ser mayor que 0' })
  }
  if (!isInt(body?.stock) || body.stock < 0) {
    details.push({ field: 'stock', message: 'El stock debe ser un entero mayor o igual que 0' })
  }
  const url = body?.image_url
  if (url !== null && url !== undefined && url !== '' && !(typeof url === 'string' && url.startsWith('https://'))) {
    details.push({ field: 'image_url', message: 'La imagen debe ser una URL https' })
  }
  return details
}

const productFields = (body) => ({
  category: body.category,
  name: body.name.trim(),
  description: body.description.trim(),
  price_cents: body.price_cents,
  stock: body.stock,
  image_url: body.image_url || null,
})

// ---------- rutas ----------

function register(body) {
  const details = validateRegister(body)
  if (details.length) return validationError(details)
  const email = body.email.trim().toLowerCase()
  if (db.users.some((u) => u.email === email)) return fail(409, 'El email ya está registrado')
  // El rol que mande el cliente se ignora: siempre customer (REQ-AUTH-01).
  const user = { id: db.nextId.users++, name: body.name.trim(), email, password: body.password, role: 'customer' }
  db.users.push(user)
  return json(201, { user: publicUser(user) })
}

function login(body) {
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  const user = db.users.find((u) => u.email === email)
  if (!user || user.password !== body?.password) return fail(401, 'Credenciales inválidas')
  return json(200, { token: `${TOKEN_PREFIX}${user.id}`, user: publicUser(user) })
}

function findProduct(id) {
  return db.products.find((p) => p.id === Number(id))
}

function listProducts(searchParams) {
  const category = searchParams.get('category')
  const list = category ? db.products.filter((p) => p.category === category) : db.products
  return json(200, structuredClone(list))
}

function createProduct(body) {
  const details = validateProduct(body)
  if (details.length) return validationError(details)
  const now = new Date().toISOString()
  const product = { id: db.nextId.products++, ...productFields(body), created_at: now, updated_at: now }
  db.products.push(product)
  return json(201, structuredClone(product))
}

function updateProduct(id, body) {
  const product = findProduct(id)
  if (!product) return fail(404, 'Producto no encontrado')
  const details = validateProduct(body)
  if (details.length) return validationError(details)
  Object.assign(product, productFields(body), { updated_at: new Date().toISOString() })
  return json(200, structuredClone(product))
}

function deleteProduct(id) {
  const product = findProduct(id)
  if (!product) return fail(404, 'Producto no encontrado')
  const sold = db.orders.some((o) => o.items.some((i) => i.product_id === product.id))
  if (sold) return fail(409, 'No se puede borrar un producto que ya se ha vendido')
  db.products = db.products.filter((p) => p !== product)
  return json(204, null)
}

function createOrder(user, body) {
  const items = body?.items
  const valid =
    Array.isArray(items) &&
    items.length > 0 &&
    items.every((i) => isInt(i?.productId) && isInt(i?.quantity) && i.quantity >= 1 && i.quantity <= 10) &&
    new Set(items.map((i) => i.productId)).size === items.length
  if (!valid) {
    return validationError([{ field: 'items', message: 'El carrito no es válido (cantidades de 1 a 10, sin repetidos)' }])
  }

  // Todo o nada, como la transacción del backend (REQ-DB-08): primero se comprueba, luego se escribe.
  const lines = []
  for (const { productId, quantity } of items) {
    const product = findProduct(productId)
    if (!product) return fail(404, 'Producto no encontrado')
    if (product.stock < quantity) return fail(409, `No hay stock suficiente de "${product.name}"`)
    lines.push({ product, quantity })
  }

  const order = {
    id: db.nextId.orders++,
    user_id: user.id,
    status: 'paid',
    created_at: new Date().toISOString(),
    // 🔒 El precio lo pone el "servidor", nunca el cliente.
    items: lines.map(({ product, quantity }) => ({
      product_id: product.id,
      name: product.name,
      quantity,
      unit_price_cents: product.price_cents,
    })),
  }
  lines.forEach(({ product, quantity }) => {
    product.stock -= quantity
  })
  db.orders.push(order)
  return json(201, publicOrder(order))
}

function listOrders(user) {
  const mine = db.orders
    .filter((o) => o.user_id === user.id)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
  return json(200, mine.map(publicOrder))
}

function getOrder(user, id) {
  const order = db.orders.find((o) => o.id === Number(id) && o.user_id === user.id)
  return order ? json(200, publicOrder(order)) : fail(404, 'Pedido no encontrado')
}

function route(method, path, body, headers) {
  const { pathname, searchParams } = new URL(path, 'http://mock')
  const [resource, id, ...rest] = pathname.split('/').filter(Boolean)
  const user = currentUser(headers)
  const needsUser = () => (user ? null : fail(401, 'Token inválido o caducado'))
  const needsAdmin = () => needsUser() ?? (user.role === 'admin' ? null : fail(403, 'No tienes permiso'))

  if (rest.length === 0) {
    if (resource === 'auth') {
      if (method === 'POST' && id === 'register') return register(body)
      if (method === 'POST' && id === 'login') return login(body)
      if (method === 'GET' && id === 'me') return needsUser() ?? json(200, { user: publicUser(user) })
    }

    if (resource === 'categories' && !id && method === 'GET') return json(200, structuredClone(db.categories))

    if (resource === 'products') {
      if (!id && method === 'GET') return listProducts(searchParams)
      if (!id && method === 'POST') return needsAdmin() ?? createProduct(body)
      if (id && method === 'GET') {
        const product = findProduct(id)
        return product ? json(200, structuredClone(product)) : fail(404, 'Producto no encontrado')
      }
      if (id && method === 'PUT') return needsAdmin() ?? updateProduct(id, body)
      if (id && method === 'DELETE') return needsAdmin() ?? deleteProduct(id)
    }

    if (resource === 'orders') {
      if (!id && method === 'POST') return needsUser() ?? createOrder(user, body)
      if (!id && method === 'GET') return needsUser() ?? listOrders(user)
      if (id && method === 'GET') return needsUser() ?? getOrder(user, id)
    }
  }

  return fail(404, 'Ruta no encontrada')
}

export async function mockFetch(method, path, body, headers) {
  if (DELAY_MS) await new Promise((resolve) => setTimeout(resolve, DELAY_MS))
  // Copia del body, como si hubiera viajado serializado por la red.
  const payload = body === undefined ? undefined : JSON.parse(JSON.stringify(body))
  return route(method, path, payload, headers)
}
