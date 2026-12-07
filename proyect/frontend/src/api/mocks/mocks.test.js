import { beforeEach, describe, expect, test } from 'vitest'
import * as auth from '../auth.js'
import * as categories from '../categories.js'
import { ApiError, tokenStorage } from '../client.js'
import * as orders from '../orders.js'
import * as products from '../products.js'
import { MOCK_USERS, resetMockDb } from './data.js'

// vite.config.js activa VITE_USE_MOCKS=true en los tests: aquí no se llama a ningún servidor.

const PRODUCT_KEYS = [
  'category', 'created_at', 'description', 'id', 'image_url', 'name', 'price_cents', 'stock', 'updated_at',
]

async function loginAs(who) {
  const { email, password } = MOCK_USERS[who]
  const { token } = await auth.login({ email, password })
  tokenStorage.set(token)
}

const validProduct = {
  category: 'consolas',
  name: 'Consola de prueba',
  description: 'Descripción de prueba',
  price_cents: 29999,
  stock: 3,
  image_url: null,
}

beforeEach(() => {
  resetMockDb()
})

describe('REQ-FE-09: mocks de autenticación (contrato de la spec 01)', () => {
  test('REQ-FE-09: login correcto devuelve token y user sin contraseña', async () => {
    const { token, user } = await auth.login(MOCK_USERS.customer)
    expect(typeof token).toBe('string')
    expect(Object.keys(user).sort()).toEqual(['email', 'id', 'name', 'role'])
    expect(user.role).toBe('customer')
  })

  test('REQ-FE-09: login incorrecto devuelve 401 "Credenciales inválidas"', async () => {
    const error = await auth.login({ email: MOCK_USERS.customer.email, password: 'Otra12345' }).catch((e) => e)
    expect(error).toMatchObject({ status: 401, message: 'Credenciales inválidas' })
  })

  test('REQ-FE-09: registro crea siempre un customer aunque se envíe role', async () => {
    const user = await auth.register({ name: 'Nuevo', email: 'nuevo@tienda.test', password: 'Nuevo1234', role: 'admin' })
    expect(user.role).toBe('customer')
    expect(user).not.toHaveProperty('password')
  })

  test('REQ-FE-09: registro con email repetido (sin distinguir mayúsculas) devuelve 409', async () => {
    const error = await auth
      .register({ name: 'Otro', email: MOCK_USERS.customer.email.toUpperCase(), password: 'Otro12345' })
      .catch((e) => e)
    expect(error.status).toBe(409)
  })

  test('REQ-FE-09: registro con datos inválidos devuelve 400 con detalle por campo', async () => {
    const error = await auth.register({ name: '', email: 'no-email', password: 'corta' }).catch((e) => e)
    expect(error.status).toBe(400)
    expect(error.details.map((d) => d.field).sort()).toEqual(['email', 'name', 'password'])
  })

  test('REQ-FE-09: /me con token devuelve el usuario y sin token 401', async () => {
    await expect(auth.me()).rejects.toMatchObject({ status: 401 })
    await loginAs('admin')
    await expect(auth.me()).resolves.toMatchObject({ role: 'admin' })
  })
})

describe('REQ-FE-09: mocks del catálogo (contrato provisional de 04)', () => {
  test('REQ-FE-09: hay tres categorías con sus slugs', async () => {
    const list = await categories.list()
    expect(list.map((c) => c.slug)).toEqual(['videojuegos', 'consolas', 'componentes-pc'])
  })

  test('REQ-FE-09: listar por categoría devuelve solo productos de esa categoría y con la forma del contrato', async () => {
    const list = await products.list('consolas')
    expect(list.length).toBeGreaterThan(0)
    for (const product of list) {
      expect(product.category).toBe('consolas')
      expect(Object.keys(product).sort()).toEqual(PRODUCT_KEYS)
      expect(Number.isInteger(product.price_cents)).toBe(true)
    }
  })

  test('REQ-FE-09: hay al menos un producto agotado para probar REQ-FE-10', async () => {
    const all = await products.list()
    expect(all.some((p) => p.stock === 0)).toBe(true)
  })

  test('REQ-FE-09: obtener un producto inexistente devuelve 404', async () => {
    await expect(products.get(99999)).rejects.toMatchObject({ status: 404 })
  })

  test('REQ-FE-09: crear producto sin token devuelve 401 y como customer 403', async () => {
    await expect(products.create(validProduct)).rejects.toMatchObject({ status: 401 })
    await loginAs('customer')
    await expect(products.create(validProduct)).rejects.toMatchObject({ status: 403 })
  })

  test('REQ-FE-09: el admin crea, edita y borra productos', async () => {
    await loginAs('admin')
    const created = await products.create(validProduct)
    expect(created).toMatchObject({ ...validProduct, id: expect.any(Number) })

    const updated = await products.update(created.id, { ...validProduct, stock: 0 })
    expect(updated.stock).toBe(0)

    await expect(products.remove(created.id)).resolves.toBeNull()
    await expect(products.get(created.id)).rejects.toMatchObject({ status: 404 })
  })

  test('REQ-FE-09: crear un producto inválido devuelve 400 con detalle por campo', async () => {
    await loginAs('admin')
    const error = await products.create({ ...validProduct, name: '', price_cents: 0 }).catch((e) => e)
    expect(error.status).toBe(400)
    expect(error.details.map((d) => d.field).sort()).toEqual(['name', 'price_cents'])
  })

  test('REQ-FE-09: borrar un producto con ventas devuelve 409 y sigue existiendo', async () => {
    // Los datos de ejemplo incluyen un pedido del customer: su producto ya tiene ventas.
    await loginAs('customer')
    const [order] = await orders.list()
    const soldId = order.items[0].product_id

    await loginAs('admin')
    await expect(products.remove(soldId)).rejects.toMatchObject({ status: 409 })
    await expect(products.get(soldId)).resolves.toMatchObject({ id: soldId })
  })
})

describe('REQ-FE-09: mocks de pedidos (contrato provisional de 06)', () => {
  test('REQ-FE-09: crear pedido sin token devuelve 401', async () => {
    await expect(orders.create([{ productId: 1, quantity: 1 }])).rejects.toMatchObject({ status: 401 })
  })

  test('REQ-FE-09: el pedido usa el precio del servidor y descuenta stock', async () => {
    await loginAs('customer')
    const [product] = (await products.list('videojuegos')).filter((p) => p.stock >= 2)

    const order = await orders.create([{ productId: product.id, quantity: 2 }])
    expect(order).toMatchObject({ status: 'paid', total_cents: product.price_cents * 2 })
    expect(order.items).toEqual([
      { product_id: product.id, name: product.name, quantity: 2, unit_price_cents: product.price_cents },
    ])
    expect((await products.get(product.id)).stock).toBe(product.stock - 2)
  })

  test('REQ-FE-09: sin stock suficiente devuelve 409 y no cambia nada', async () => {
    await loginAs('customer')
    const [product] = await products.list('consolas')
    const before = await orders.list()

    const error = await orders.create([{ productId: product.id, quantity: product.stock + 1 }]).catch((e) => e)
    expect(error.status).toBe(409)
    expect((await products.get(product.id)).stock).toBe(product.stock)
    expect(await orders.list()).toHaveLength(before.length)
  })

  test('REQ-FE-09: cada usuario solo ve sus pedidos, del más reciente al más antiguo', async () => {
    await loginAs('customer')
    const [product] = (await products.list('videojuegos')).filter((p) => p.stock > 0)
    await orders.create([{ productId: product.id, quantity: 1 }])

    const mine = await orders.list()
    expect(mine.length).toBeGreaterThanOrEqual(2)
    const dates = mine.map((o) => o.created_at)
    expect(dates).toEqual([...dates].sort().reverse())

    await loginAs('admin')
    const adminOrders = await orders.list()
    expect(adminOrders.some((o) => mine.some((m) => m.id === o.id))).toBe(false)
  })

  test('REQ-FE-09: el pedido de otro usuario devuelve 404', async () => {
    await loginAs('customer')
    const [mine] = await orders.list()
    await loginAs('admin')
    await expect(orders.get(mine.id)).rejects.toMatchObject({ status: 404 })
  })
})

describe('REQ-FE-09: formato común de error (REQ-API-04)', () => {
  test('REQ-FE-09: una ruta desconocida devuelve 404 con error.message', async () => {
    const { request } = await import('../client.js')
    const error = await request('GET', '/no-existe').catch((e) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(404)
    expect(error.message).toEqual(expect.any(String))
  })
})
