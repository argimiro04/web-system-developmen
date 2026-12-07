import { request } from './client.js'

/** GET /api/categories → [{ slug, name }] */
export function list() {
  return request('GET', '/categories')
}
