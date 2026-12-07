import { request } from './client.js'

/**
 * POST /api/orders → Order (pago simulado).
 * 🔒 Solo se envían ids y cantidades: el precio lo pone el servidor (REQ-FE-13).
 */
export function create(items) {
  return request('POST', '/orders', {
    items: items.map(({ productId, quantity }) => ({ productId, quantity })),
  })
}

/** GET /api/orders → [Order] (solo los del usuario) */
export function list() {
  return request('GET', '/orders')
}

/** GET /api/orders/:id → Order */
export function get(id) {
  return request('GET', `/orders/${encodeURIComponent(id)}`)
}
