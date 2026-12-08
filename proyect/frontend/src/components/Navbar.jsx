import { Link, useLocation, useMatch } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { useCart } from '../context/CartContext.jsx'
import { CATEGORIES, DEFAULT_CATEGORY } from '../utils/categories.js'
import './Navbar.css'

// REQ-FE-02: pestañas del catálogo, carrito y enlaces según la sesión y el rol.
export default function Navbar() {
  const { user, isAdmin, logout } = useAuth()
  const { cartCount } = useCart()
  const { pathname } = useLocation()
  const tabMatch = useMatch('/catalogo/:categoria')
  // En `/` se ve la pestaña por defecto, así que también se marca como activa.
  const activeTab = tabMatch?.params.categoria ?? (pathname === '/' ? DEFAULT_CATEGORY : null)

  return (
    <header className="site-header">
      <nav className="navbar" aria-label="Principal">
        <Link to="/" className="navbar__brand">
          Tienda Gamer
        </Link>

        <ul className="navbar__tabs">
          {CATEGORIES.map(({ slug, name }) => (
            <li key={slug}>
              <Link to={`/catalogo/${slug}`} aria-current={activeTab === slug ? 'page' : undefined}>
                {name}
              </Link>
            </li>
          ))}
        </ul>

        <ul className="navbar__account">
          <li>
            <Link to="/carrito">{cartCount > 0 ? `Carrito (${cartCount})` : 'Carrito'}</Link>
          </li>
          {user ? (
            <>
              {isAdmin && (
                <li>
                  <Link to="/admin">Admin</Link>
                </li>
              )}
              <li>
                <Link to="/pedidos">Mis pedidos</Link>
              </li>
              <li>
                <button type="button" className="navbar__logout" onClick={logout}>
                  Salir
                </button>
              </li>
            </>
          ) : (
            <>
              <li>
                <Link to="/login">Iniciar sesión</Link>
              </li>
              <li>
                <Link to="/register">Registrarse</Link>
              </li>
            </>
          )}
        </ul>
      </nav>
    </header>
  )
}
