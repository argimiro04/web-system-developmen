import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route } from 'react-router-dom'
import { afterEach, describe, expect, test } from 'vitest'
import { tokenStorage } from '../api/client.js'
import { MOCK_USERS } from '../api/mocks/data.js'
import { mockSettings } from '../api/mocks/handlers.js'
import { loginAs, renderWithProviders } from '../test/helpers.jsx'
import Login from './Login.jsx'

const routes = [
  <Route key="home" path="/" element={<p>Inicio</p>} />,
  <Route key="orders" path="/pedidos" element={<p>Mis pedidos</p>} />,
  <Route key="login" path="/login" element={<Login />} />,
  <Route key="register" path="/register" element={<p>Registro</p>} />,
]

async function fillAndSubmit(email, password) {
  if (email) await userEvent.type(await screen.findByLabelText('Email'), email)
  if (password) await userEvent.type(screen.getByLabelText('Contraseña'), password)
  await userEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))
}

afterEach(() => {
  mockSettings.delayMs = 0
})

describe('REQ-FE-04: página de login', () => {
  test('REQ-FE-04: con credenciales correctas guarda el token y va al catálogo', async () => {
    renderWithProviders(routes, { route: '/login' })
    await fillAndSubmit(MOCK_USERS.customer.email, MOCK_USERS.customer.password)

    expect(await screen.findByText('Inicio')).toBeInTheDocument()
    expect(tokenStorage.get()).toEqual(expect.any(String))
  })

  test('REQ-FE-04: un 401 muestra "Credenciales inválidas" sin decir qué campo falla', async () => {
    renderWithProviders(routes, { route: '/login' })
    await fillAndSubmit(MOCK_USERS.customer.email, 'NoEsLaBuena1')

    expect(await screen.findByRole('alert')).toHaveTextContent('Credenciales inválidas')
    expect(screen.getByLabelText('Email')).not.toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('Contraseña')).not.toHaveAttribute('aria-invalid', 'true')
    expect(tokenStorage.get()).toBeNull()
  })

  test('REQ-FE-04: tiene enlace al registro', async () => {
    renderWithProviders(routes, { route: '/login' })
    expect(await screen.findByRole('link', { name: /regístrate/i })).toHaveAttribute('href', '/register')
  })

  test('REQ-FE-04: un usuario con sesión que entra en /login va al catálogo', async () => {
    await loginAs('customer')
    renderWithProviders(routes, { route: '/login' })
    expect(await screen.findByText('Inicio')).toBeInTheDocument()
  })
})

describe('REQ-FE-03: volver a la página pedida tras el login', () => {
  test('REQ-FE-03: si venía de /pedidos, vuelve a /pedidos', async () => {
    renderWithProviders(routes, { route: { pathname: '/login', state: { from: '/pedidos' } } })
    await fillAndSubmit(MOCK_USERS.customer.email, MOCK_USERS.customer.password)
    expect(await screen.findByText('Mis pedidos')).toBeInTheDocument()
  })

  test.each(['//evil.example.com', 'https://evil.example.com', 'javascript:alert(1)'])(
    'REQ-FE-03: un destino externo (%s) se ignora y va al catálogo',
    async (from) => {
      renderWithProviders(routes, { route: { pathname: '/login', state: { from } } })
      await fillAndSubmit(MOCK_USERS.customer.email, MOCK_USERS.customer.password)
      expect(await screen.findByText('Inicio')).toBeInTheDocument()
    },
  )
})

describe('REQ-FE-06 / REQ-FE-08: validación y envío del login', () => {
  test('REQ-FE-06: con campos vacíos muestra errores por campo y no envía', async () => {
    renderWithProviders(routes, { route: '/login' })
    await fillAndSubmit('', '')

    const email = screen.getByLabelText('Email')
    expect(email).toHaveAttribute('aria-invalid', 'true')
    expect(email).toHaveAccessibleDescription('Escribe tu email')
    expect(screen.getByLabelText('Contraseña')).toHaveAccessibleDescription('Escribe tu contraseña')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(tokenStorage.get()).toBeNull()
  })

  test('REQ-FE-08: el botón se desactiva y muestra estado de carga mientras se envía', async () => {
    mockSettings.delayMs = 50
    renderWithProviders(routes, { route: '/login' })
    await fillAndSubmit(MOCK_USERS.customer.email, MOCK_USERS.customer.password)

    expect(screen.getByRole('button', { name: 'Entrando…' })).toBeDisabled()
    expect(await screen.findByText('Inicio')).toBeInTheDocument()
  })
})
