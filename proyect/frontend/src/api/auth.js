import { request } from './client.js'

/** POST /api/auth/register → user (spec 01, REQ-AUTH-01) */
export async function register({ name, email, password }) {
  const { user } = await request('POST', '/auth/register', { name, email, password })
  return user
}

/** POST /api/auth/login → { token, user } (REQ-AUTH-04) */
export function login({ email, password }) {
  return request('POST', '/auth/login', { email, password })
}

/** GET /api/auth/me → user */
export async function me() {
  const { user } = await request('GET', '/auth/me')
  return user
}
