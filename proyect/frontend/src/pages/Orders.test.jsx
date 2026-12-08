import { screen, within } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { mockSettings } from '../api/mocks/handlers.js'
import * as ordersApi from '../api/orders.js'
import { loginAs, renderApp } from '../test/helpers.jsx'
import { formatDate } from '../utils/money.js'

const ZELDA = 'The Legend of Zelda: Tears of the Kingdom'

function orderCard(id) {
  return within(screen.getByRole('heading', { name: `Pedido #${id}` }).closest('article'))
}

describe('REQ-FE-13: Mis pedidos', () => {
  test('REQ-FE-13: muestra el estado de carga mientras llegan los pedidos', async () => {
    await loginAs('customer')
    // Con retardo 0 los pedidos llegarían antes de poder ver el estado de carga.
    mockSettings.delayMs = 30
    try {
      renderApp({ route: '/pedidos' })
      await screen.findByRole('heading', { level: 1, name: 'Mis pedidos' })
      expect(screen.getByRole('status')).toHaveTextContent('Cargando')
      await screen.findByRole('heading', { name: 'Pedido #1' })
    } finally {
      mockSettings.delayMs = 0
    }
  })

  test('REQ-FE-13: lista los pedidos con fecha, estado, líneas y total', async () => {
    await loginAs('customer')
    renderApp({ route: '/pedidos' })
    await screen.findByRole('heading', { name: 'Pedido #1' })
    const order = orderCard(1)

    expect(order.getByText(formatDate('2026-11-15T18:30:00.000Z'))).toBeInTheDocument()
    expect(order.getByText('Pagado')).toBeInTheDocument()
    expect(order.getByText(`1 × ${ZELDA}`)).toBeInTheDocument()
    expect(order.getByTestId('order-total')).toHaveTextContent(/59,99\s€/)
  })

  test('REQ-FE-13: el pedido más reciente aparece primero', async () => {
    await loginAs('customer')
    await ordersApi.create([{ productId: 2, quantity: 3 }])
    renderApp({ route: '/pedidos' })
    await screen.findByRole('heading', { name: 'Pedido #1' })

    const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    expect(headings).toEqual(['Pedido #100', 'Pedido #1'])
    expect(orderCard(100).getByText('3 × Mario Kart 8 Deluxe')).toBeInTheDocument()
    expect(orderCard(100).getByTestId('order-total')).toHaveTextContent(/149,97\s€/)
  })

  test('REQ-FE-13: sin pedidos muestra "Todavía no has hecho ningún pedido"', async () => {
    await loginAs('admin')
    renderApp({ route: '/pedidos' })
    expect(await screen.findByText('Todavía no has hecho ningún pedido')).toBeInTheDocument()
  })
})
