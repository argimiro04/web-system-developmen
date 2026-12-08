import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route } from 'react-router-dom'
import { describe, expect, test } from 'vitest'
import { AUTH_LOGOUT_EVENT, tokenStorage } from '../api/client.js'
import { MOCK_USERS } from '../api/mocks/data.js'
import { loginAs, renderWithProviders } from '../test/helpers.jsx'
import { useAuth } from './AuthContext.jsx'

function Consumer() {
  const { user, loading, login, register, logout } = useAuth()
  if (loading) return <p>cargando sesión</p>
  return (
    <div>
      <p>usuario: {user ? `${user.name} (${user.role})` : 'anónimo'}</p>
      <button onClick={() => login(MOCK_USERS.customer)}>entrar</button>
      <button onClick={() => register({ name: 'Nueva', email: 'nueva@tienda.test', password: 'Nueva1234' })}>
        registrar
      </button>
      <button onClick={logout}>salir</button>
    </div>
  )
}

const routes = [
  <Route key="home" path="/" element={<Consumer />} />,
  <Route key="login" path="/login" element={<p>página de login</p>} />,
]

describe('REQ-FE-04: sesión en AuthContext', () => {
  test('REQ-FE-04: sin token, la sesión arranca como anónima', async () => {
    renderWithProviders(routes)
    expect(await screen.findByText('usuario: anónimo')).toBeInTheDocument()
  })

  test('REQ-FE-04: con un token guardado, recupera el usuario con /me al cargar', async () => {
    await loginAs('admin')
    renderWithProviders(routes)
    expect(await screen.findByText('usuario: Admin Tienda (admin)')).toBeInTheDocument()
  })

  test('REQ-FE-04: si /me responde 401, se borra la sesión', async () => {
    tokenStorage.set('mock-token-inexistente')
    renderWithProviders(routes)
    await waitFor(() => expect(tokenStorage.get()).toBeNull())
    expect(screen.queryByText(/usuario: .*\(/)).not.toBeInTheDocument()
  })

  test('REQ-FE-04: login guarda el token y el usuario', async () => {
    renderWithProviders(routes)
    await userEvent.click(await screen.findByRole('button', { name: 'entrar' }))
    expect(await screen.findByText('usuario: Cliente Demo (customer)')).toBeInTheDocument()
    expect(tokenStorage.get()).toEqual(expect.any(String))
  })

  test('REQ-FE-04: el registro inicia sesión automáticamente', async () => {
    renderWithProviders(routes)
    await userEvent.click(await screen.findByRole('button', { name: 'registrar' }))
    expect(await screen.findByText('usuario: Nueva (customer)')).toBeInTheDocument()
    expect(tokenStorage.get()).toEqual(expect.any(String))
  })

  test('REQ-FE-04: logout borra token y usuario, pero no el carrito', async () => {
    await loginAs('customer')
    localStorage.setItem('cart', JSON.stringify([{ productId: 1, quantity: 2 }]))
    renderWithProviders(routes)

    await userEvent.click(await screen.findByRole('button', { name: 'salir' }))
    expect(tokenStorage.get()).toBeNull()
    expect(await screen.findByText('página de login')).toBeInTheDocument()
    expect(localStorage.getItem('cart')).not.toBeNull()
  })
})

describe('REQ-FE-03: un 401 en cualquier petición cierra la sesión', () => {
  test('REQ-FE-03: el evento de logout del cliente borra el usuario y lleva a /login', async () => {
    await loginAs('customer')
    renderWithProviders(routes)
    await screen.findByText('usuario: Cliente Demo (customer)')

    act(() => {
      window.dispatchEvent(new Event(AUTH_LOGOUT_EVENT))
    })
    expect(await screen.findByText('página de login')).toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent('/login')
  })
})
