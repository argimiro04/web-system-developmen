import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { MOCK_USERS, db } from '../api/mocks/data.js'
import { mockSettings } from '../api/mocks/handlers.js'
import { loginAs, renderApp } from '../test/helpers.jsx'

const ZELDA = 'The Legend of Zelda: Tears of the Kingdom'
const PS5 = 'PlayStation 5 Digital Edition'

const saveCart = (items) => localStorage.setItem('cart', JSON.stringify(items))
const stored = () => JSON.parse(localStorage.getItem('cart'))

function lineOf(name) {
  return within(screen.getByRole('link', { name }).closest('li'))
}

async function openCart(items) {
  if (items) saveCart(items)
  renderApp({ route: '/carrito' })
  if (items?.length) await screen.findByRole('link', { name: ZELDA })
}

describe('REQ-FE-12: página del carrito', () => {
  test('REQ-FE-12: un carrito vacío muestra "Tu carrito está vacío" y no tiene botón de pagar', () => {
    renderApp({ route: '/carrito' })
    expect(screen.getByRole('heading', { level: 1, name: 'Carrito' })).toBeInTheDocument()
    expect(screen.getByText('Tu carrito está vacío')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Pagar/ })).not.toBeInTheDocument()
  })

  test('REQ-FE-12: muestra cada línea con precio, subtotal y el total', async () => {
    await openCart([
      { productId: 1, quantity: 2 },
      { productId: 5, quantity: 1 },
    ])
    expect(lineOf(ZELDA).getByText(/59,99\s€/)).toBeInTheDocument()
    expect(lineOf(ZELDA).getByText(/119,98\s€/)).toBeInTheDocument()
    expect(lineOf(PS5).getAllByText(/499,99\s€/).length).toBeGreaterThan(0)
    expect(screen.getByTestId('cart-total')).toHaveTextContent(/619,97\s€/)
  })

  test('REQ-FE-12: 🔒 los precios se piden a la API; un precio guardado en el navegador se ignora', async () => {
    saveCart([{ productId: 1, quantity: 1, price_cents: 1, name: 'Trampa' }])
    renderApp({ route: '/carrito' })
    await screen.findByRole('link', { name: ZELDA })
    expect(screen.getByTestId('cart-total')).toHaveTextContent(/59,99\s€/)
    expect(screen.queryByText('Trampa')).not.toBeInTheDocument()
  })

  test('REQ-FE-12: muestra el estado de carga mientras llegan los productos', async () => {
    saveCart([{ productId: 1, quantity: 1 }])
    renderApp({ route: '/carrito' })
    expect(screen.getByRole('status')).toHaveTextContent('Cargando')
    await screen.findByRole('link', { name: ZELDA })
  })

  test('REQ-FE-12: cambiar la cantidad actualiza subtotal, total y localStorage', async () => {
    await openCart([{ productId: 1, quantity: 1 }])
    await userEvent.selectOptions(lineOf(ZELDA).getByLabelText(`Cantidad de ${ZELDA}`), '3')

    expect(lineOf(ZELDA).getByText(/179,97\s€/)).toBeInTheDocument()
    expect(screen.getByTestId('cart-total')).toHaveTextContent(/179,97\s€/)
    expect(stored()).toEqual([{ productId: 1, quantity: 3 }])
  })

  test('REQ-FE-12: el selector de cantidad llega hasta min(stock, 10)', async () => {
    await openCart([
      { productId: 1, quantity: 1 },
      { productId: 8, quantity: 1 },
    ])
    const options = within(screen.getByLabelText('Cantidad de NVIDIA GeForce RTX 4070 SUPER')).getAllByRole('option')
    expect(options).toHaveLength(4)
    expect(within(screen.getByLabelText(`Cantidad de ${ZELDA}`)).getAllByRole('option')).toHaveLength(10)
  })

  test('REQ-FE-12: si el stock bajó, la cantidad se ajusta al stock disponible', async () => {
    db.products.find((p) => p.id === 1).stock = 2
    await openCart([{ productId: 1, quantity: 5 }])
    expect(lineOf(ZELDA).getByLabelText(`Cantidad de ${ZELDA}`)).toHaveValue('2')
    expect(stored()).toEqual([{ productId: 1, quantity: 2 }])
  })

  test('REQ-FE-12: quitar una línea', async () => {
    await openCart([
      { productId: 1, quantity: 1 },
      { productId: 5, quantity: 1 },
    ])
    await userEvent.click(screen.getByRole('button', { name: `Quitar ${PS5}` }))

    expect(screen.queryByRole('link', { name: PS5 })).not.toBeInTheDocument()
    expect(stored()).toEqual([{ productId: 1, quantity: 1 }])
    expect(screen.getByTestId('cart-total')).toHaveTextContent(/59,99\s€/)
  })

  test('REQ-FE-12: al quitar la última línea se muestra el carrito vacío', async () => {
    await openCart([{ productId: 1, quantity: 1 }])
    await userEvent.click(screen.getByRole('button', { name: `Quitar ${ZELDA}` }))
    expect(screen.getByText('Tu carrito está vacío')).toBeInTheDocument()
  })

  test('REQ-FE-12: un producto que ya no existe (404) se quita del carrito avisando', async () => {
    await openCart([
      { productId: 1, quantity: 1 },
      { productId: 999, quantity: 1 },
    ])
    expect(screen.getByText(/ya no están disponibles/)).toBeInTheDocument()
    expect(stored()).toEqual([{ productId: 1, quantity: 1 }])
  })

  test('REQ-FE-12: la barra de navegación muestra el número de unidades', async () => {
    await openCart([
      { productId: 1, quantity: 2 },
      { productId: 5, quantity: 1 },
    ])
    const nav = within(screen.getByRole('navigation', { name: 'Principal' }))
    expect(nav.getByRole('link', { name: 'Carrito (3)' })).toHaveAttribute('href', '/carrito')
  })
})

describe('REQ-FE-13: pago simulado', () => {
  const payButton = () => screen.getByRole('button', { name: 'Pagar (simulado)' })

  test('REQ-FE-13: 🔒 hay un botón "Pagar (simulado)" y ningún campo de tarjeta, IBAN u otro dato de pago', async () => {
    await openCart([{ productId: 1, quantity: 1 }])
    expect(payButton()).toBeEnabled()
    expect(screen.queryAllByRole('textbox')).toHaveLength(0)
    expect(screen.queryAllByRole('spinbutton')).toHaveLength(0)
    expect(document.querySelectorAll('input')).toHaveLength(0)
    expect(screen.queryByText(/tarjeta|IBAN|CVV|caducidad/i)).not.toBeInTheDocument()
  })

  test('REQ-FE-13: sin sesión, pagar lleva a /login y al volver sigue en /carrito con su carrito', async () => {
    await openCart([{ productId: 1, quantity: 2 }])
    await userEvent.click(payButton())
    expect(await screen.findByRole('heading', { level: 1, name: 'Iniciar sesión' })).toBeInTheDocument()

    await userEvent.type(screen.getByLabelText('Email'), MOCK_USERS.customer.email)
    await userEvent.type(screen.getByLabelText('Contraseña'), MOCK_USERS.customer.password)
    await userEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    expect(await screen.findByRole('link', { name: ZELDA })).toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent('/carrito')
    expect(stored()).toEqual([{ productId: 1, quantity: 2 }])
    expect(db.orders).toHaveLength(1)
  })

  test('REQ-FE-13: con sesión, pagar crea el pedido, vacía el carrito y va a /pedidos con confirmación', async () => {
    await loginAs('customer')
    await openCart([
      { productId: 1, quantity: 2 },
      { productId: 5, quantity: 1 },
    ])
    await userEvent.click(payButton())

    expect(await screen.findByText(/Tu pedido #100 se ha realizado correctamente/)).toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent('/pedidos')
    expect(stored()).toEqual([])
    const order = db.orders.find((o) => o.id === 100)
    expect(order.items).toEqual([
      { product_id: 1, name: ZELDA, quantity: 2, unit_price_cents: 5999 },
      { product_id: 5, name: PS5, quantity: 1, unit_price_cents: 49999 },
    ])
    const nav = within(screen.getByRole('navigation', { name: 'Principal' }))
    expect(nav.getByRole('link', { name: 'Carrito' })).toBeInTheDocument()
  })

  test('REQ-FE-13: un 409 (sin stock) muestra el mensaje y no vacía el carrito', async () => {
    await loginAs('customer')
    await openCart([{ productId: 1, quantity: 2 }])
    db.products.find((p) => p.id === 1).stock = 1
    await userEvent.click(payButton())

    expect(await screen.findByRole('alert')).toHaveTextContent(`No hay stock suficiente de "${ZELDA}"`)
    expect(screen.getByTestId('location')).toHaveTextContent('/carrito')
    expect(stored()).toHaveLength(1)
    expect(db.orders).toHaveLength(1)
  })

  test('REQ-FE-08: el botón de pagar se desactiva mientras se envía (evita pedidos duplicados)', async () => {
    await loginAs('customer')
    await openCart([{ productId: 1, quantity: 1 }])
    mockSettings.delayMs = 30
    try {
      await userEvent.click(payButton())
      expect(screen.getByRole('button', { name: 'Pagando…' })).toBeDisabled()
      await screen.findByText(/Tu pedido #100/)
    } finally {
      mockSettings.delayMs = 0
    }
    expect(db.orders).toHaveLength(2)
  })

  test('REQ-FE-13: con un producto agotado en el carrito no se puede pagar', async () => {
    await openCart([
      { productId: 1, quantity: 1 },
      { productId: 3, quantity: 1 },
    ])
    expect(lineOf('God of War Ragnarök').getByText('Agotado')).toBeInTheDocument()
    expect(payButton()).toBeDisabled()
    expect(screen.getByText('Quita los productos agotados para poder pagar')).toBeInTheDocument()
  })
})
