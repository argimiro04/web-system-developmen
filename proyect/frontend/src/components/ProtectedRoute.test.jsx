import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route } from 'react-router-dom'
import { describe, expect, test } from 'vitest'
import { tokenStorage } from '../api/client.js'
import { MOCK_USERS } from '../api/mocks/data.js'
import Login from '../pages/Login.jsx'
import { loginAs, renderWithProviders } from '../test/helpers.jsx'
import AdminRoute from './AdminRoute.jsx'
import ProtectedRoute from './ProtectedRoute.jsx'

const routes = [
  <Route key="home" path="/" element={<p>Catálogo</p>} />,
  <Route key="login" path="/login" element={<Login />} />,
  <Route key="protected" element={<ProtectedRoute />}>
    <Route path="/pedidos" element={<p>Mis pedidos</p>} />
  </Route>,
  <Route key="admin" element={<AdminRoute />}>
    <Route path="/admin" element={<p>Panel de admin</p>} />
  </Route>,
]

describe('REQ-FE-03: rutas protegidas', () => {
  test.each(['/pedidos', '/admin'])('REQ-FE-03: sin sesión, %s redirige a /login', async (path) => {
    renderWithProviders(routes, { route: path })
    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent('/login')
  })

  test('REQ-FE-03: con un token caducado, /pedidos redirige a /login y borra el token', async () => {
    tokenStorage.set('mock-token-caducado')
    renderWithProviders(routes, { route: '/pedidos' })
    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(tokenStorage.get()).toBeNull()
  })

  test('REQ-FE-03: tras iniciar sesión vuelve a la página que pedía', async () => {
    renderWithProviders(routes, { route: '/pedidos' })
    await userEvent.type(await screen.findByLabelText('Email'), MOCK_USERS.customer.email)
    await userEvent.type(screen.getByLabelText('Contraseña'), MOCK_USERS.customer.password)
    await userEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))

    expect(await screen.findByText('Mis pedidos')).toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent('/pedidos')
  })

  test('REQ-FE-03: un customer con sesión entra en /pedidos', async () => {
    await loginAs('customer')
    renderWithProviders(routes, { route: '/pedidos' })
    expect(await screen.findByText('Mis pedidos')).toBeInTheDocument()
  })

  test('REQ-FE-03: un customer que entra en /admin vuelve al catálogo', async () => {
    await loginAs('customer')
    renderWithProviders(routes, { route: '/admin' })
    expect(await screen.findByText('Catálogo')).toBeInTheDocument()
    expect(screen.queryByText('Panel de admin')).not.toBeInTheDocument()
  })

  test('REQ-FE-03: un admin entra en /admin', async () => {
    await loginAs('admin')
    renderWithProviders(routes, { route: '/admin' })
    expect(await screen.findByText('Panel de admin')).toBeInTheDocument()
  })

  test('REQ-FE-03: mientras se comprueba la sesión no se redirige ni se muestra la página', async () => {
    await loginAs('admin')
    renderWithProviders(routes, { route: '/admin' })
    expect(screen.getByRole('status')).toHaveTextContent('Cargando')
    expect(screen.queryByText('Panel de admin')).not.toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent('/admin')
    await screen.findByText('Panel de admin')
  })
})
