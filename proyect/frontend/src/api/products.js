import { request } from './client.js'

const productPath = (id) => `/products/${encodeURIComponent(id)}`

/** GET /api/products[?category=slug] → [Product] */
export function list(category) {
  const query = category ? `?category=${encodeURIComponent(category)}` : ''
  return request('GET', `/products${query}`)
}

/** GET /api/products/:id → Product */
export function get(id) {
  return request('GET', productPath(id))
}

/** POST /api/products (admin) → Product */
export function create(product) {
  return request('POST', '/products', product)
}

/** PUT /api/products/:id (admin) → Product */
export function update(id, product) {
  return request('PUT', productPath(id), product)
}

/** DELETE /api/products/:id (admin) → null */
export function remove(id) {
  return request('DELETE', productPath(id))
}
