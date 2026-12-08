import { render } from '@testing-library/react'
import { MemoryRouter, Routes, useLocation } from 'react-router-dom'
import * as authApi from '../api/auth.js'
import { tokenStorage } from '../api/client.js'
import { MOCK_USERS } from '../api/mocks/data.js'
import App from '../App.jsx'
import { AuthProvider } from '../context/AuthContext.jsx'
import { CartProvider } from '../context/CartContext.jsx'

function LocationDisplay() {
  const location = useLocation()
  return <div data-testid="location">{location.pathname}</div>
}

/**
 * Pinta `routes` (elementos <Route>) dentro de MemoryRouter + AuthProvider + CartProvider.
 * `route` puede ser una ruta o { pathname, state } para simular el state de React Router.
 */
export function renderWithProviders(routes, { route = '/' } = {}) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>
        <CartProvider>
          <LocationDisplay />
          <Routes>{routes}</Routes>
        </CartProvider>
      </AuthProvider>
    </MemoryRouter>,
  )
}

/** Pinta la app completa (navbar + rutas de App.jsx) en `route`. */
export function renderApp({ route = '/' } = {}) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>
        <CartProvider>
          <LocationDisplay />
          <App />
        </CartProvider>
      </AuthProvider>
    </MemoryRouter>,
  )
}

/** Inicia sesión contra los mocks y guarda el token, como si el usuario ya hubiera entrado. */
export async function loginAs(who) {
  const { token, user } = await authApi.login(MOCK_USERS[who])
  tokenStorage.set(token)
  return user
}
