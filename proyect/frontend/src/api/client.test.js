import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { ApiError, AUTH_LOGOUT_EVENT, request, tokenStorage } from './client.js'

// Estos tests prueban el cliente real (fetch), no los mocks.
beforeEach(() => {
  vi.stubEnv('VITE_USE_MOCKS', 'false')
  vi.stubEnv('VITE_API_URL', 'http://api.test/api')
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

function mockFetch(status, body, { json = true } = {}) {
  const fetchMock = vi.fn().mockResolvedValue(
    new Response(body === null ? null : json ? JSON.stringify(body) : body, {
      status,
      headers: json ? { 'Content-Type': 'application/json' } : { 'Content-Type': 'text/html' },
    }),
  )
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

describe('REQ-FE-01: URL de la API', () => {
  test('REQ-FE-01: las peticiones usan VITE_API_URL como base', async () => {
    const fetchMock = mockFetch(200, [])
    await request('GET', '/products')
    expect(fetchMock.mock.calls[0][0]).toBe('http://api.test/api/products')
  })
})

describe('REQ-FE-05: almacenamiento y uso del token', () => {
  test('REQ-FE-05: el token se guarda en localStorage con la clave "token"', () => {
    tokenStorage.set('abc')
    expect(localStorage.getItem('token')).toBe('abc')
    expect(tokenStorage.get()).toBe('abc')
    tokenStorage.clear()
    expect(tokenStorage.get()).toBeNull()
  })

  test('REQ-FE-05: con token, envía Authorization: Bearer <token>', async () => {
    tokenStorage.set('abc')
    const fetchMock = mockFetch(200, {})
    await request('GET', '/auth/me')
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer abc')
  })

  test('REQ-FE-05: sin token, no envía la cabecera Authorization', async () => {
    const fetchMock = mockFetch(200, [])
    await request('GET', '/products')
    expect(fetchMock.mock.calls[0][1].headers).not.toHaveProperty('Authorization')
  })

  test('REQ-FE-05: el body se envía como JSON', async () => {
    const fetchMock = mockFetch(201, { ok: true })
    await request('POST', '/orders', { items: [{ productId: 1, quantity: 2 }] })
    const [, options] = fetchMock.mock.calls[0]
    expect(options.method).toBe('POST')
    expect(options.headers['Content-Type']).toBe('application/json')
    expect(JSON.parse(options.body)).toEqual({ items: [{ productId: 1, quantity: 2 }] })
  })
})

describe('REQ-FE-08: respuestas y errores', () => {
  test('REQ-FE-08: devuelve el JSON de una respuesta correcta', async () => {
    mockFetch(200, [{ id: 1 }])
    await expect(request('GET', '/products')).resolves.toEqual([{ id: 1 }])
  })

  test('REQ-FE-08: un 204 devuelve null', async () => {
    mockFetch(204, null)
    await expect(request('DELETE', '/products/1')).resolves.toBeNull()
  })

  test('REQ-FE-08: un error del backend lanza ApiError con status, message y details', async () => {
    mockFetch(400, {
      error: { message: 'Datos no válidos', details: [{ field: 'email', message: 'Email no válido' }] },
    })
    const error = await request('POST', '/auth/register', {}).catch((e) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(400)
    expect(error.message).toBe('Datos no válidos')
    expect(error.details).toEqual([{ field: 'email', message: 'Email no válido' }])
  })

  test('REQ-FE-08: sin details, ApiError.details es una lista vacía', async () => {
    mockFetch(404, { error: { message: 'Producto no encontrado' } })
    const error = await request('GET', '/products/9').catch((e) => e)
    expect(error.details).toEqual([])
  })

  test('REQ-FE-08: sin conexión, lanza ApiError(0) con mensaje genérico', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    const error = await request('GET', '/products').catch((e) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(0)
    expect(error.message).toBe('No se pudo conectar con el servidor')
  })

  test('REQ-FE-08: un error sin el formato común muestra un mensaje genérico', async () => {
    mockFetch(500, '<h1>Internal</h1>', { json: false })
    const error = await request('GET', '/products').catch((e) => e)
    expect(error.status).toBe(500)
    expect(error.message).toBe('Error inesperado del servidor')
  })
})

describe('REQ-FE-03: 401 cierra la sesión', () => {
  test('REQ-FE-03: un 401 con token borra el token y emite el evento de logout', async () => {
    tokenStorage.set('caducado')
    mockFetch(401, { error: { message: 'Token inválido o caducado' } })
    const listener = vi.fn()
    window.addEventListener(AUTH_LOGOUT_EVENT, listener)

    await expect(request('GET', '/orders')).rejects.toMatchObject({ status: 401 })
    expect(tokenStorage.get()).toBeNull()
    expect(listener).toHaveBeenCalledTimes(1)

    window.removeEventListener(AUTH_LOGOUT_EVENT, listener)
  })

  test('REQ-FE-03: un 401 sin token (login fallido) no emite el evento de logout', async () => {
    mockFetch(401, { error: { message: 'Credenciales inválidas' } })
    const listener = vi.fn()
    window.addEventListener(AUTH_LOGOUT_EVENT, listener)

    await expect(request('POST', '/auth/login', {})).rejects.toMatchObject({ status: 401 })
    expect(listener).not.toHaveBeenCalled()

    window.removeEventListener(AUTH_LOGOUT_EVENT, listener)
  })
})
