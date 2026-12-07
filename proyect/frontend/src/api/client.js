// 🔒 Único módulo que lee el token y hace peticiones HTTP (REQ-FE-05).
// Con VITE_USE_MOCKS=true responde con los datos simulados de ./mocks (REQ-FE-09).

const TOKEN_KEY = 'token'
export const AUTH_LOGOUT_EVENT = 'auth:logout'

const NETWORK_ERROR = 'No se pudo conectar con el servidor'
const UNEXPECTED_ERROR = 'Error inesperado del servidor'

export class ApiError extends Error {
  constructor(status, message, details = []) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
  }
}

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

// Se leen en cada petición (no al importar) para que los tests puedan cambiarlas.
const mocksEnabled = () => import.meta.env.VITE_USE_MOCKS === 'true'
const apiUrl = () => (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '')

async function send(method, path, body, headers) {
  if (mocksEnabled()) {
    const { mockFetch } = await import('./mocks/handlers.js')
    return mockFetch(method, path, body, headers)
  }
  return fetch(`${apiUrl()}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

async function readJson(response) {
  try {
    return await response.json()
  } catch {
    return null
  }
}

/**
 * Hace una petición a la API y devuelve el JSON (o null si es 204).
 * Lanza ApiError con el formato común de errores (REQ-API-04).
 */
export async function request(method, path, body) {
  const token = tokenStorage.get()
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  let response
  try {
    response = await send(method, path, body, headers)
  } catch {
    throw new ApiError(0, NETWORK_ERROR)
  }

  if (response.status === 204) return null

  const data = await readJson(response)
  if (response.ok) return data

  // REQ-FE-03: token caducado o manipulado → cerrar la sesión en toda la app.
  if (response.status === 401 && token) {
    tokenStorage.clear()
    window.dispatchEvent(new Event(AUTH_LOGOUT_EVENT))
  }

  const error = data?.error
  if (typeof error?.message !== 'string') {
    throw new ApiError(response.status, UNEXPECTED_ERROR)
  }
  throw new ApiError(response.status, error.message, Array.isArray(error.details) ? error.details : [])
}
