import { Navigate, useNavigate } from 'react-router-dom'
import { getToken, removeToken } from './api.js'

// Página / (protegida): dashboard con la lista de juegos. El CRUD se añade en el siguiente paso.
export default function Games() {
  const navigate = useNavigate()

  // Ruta protegida: sin token no se entra, se redirige a /login.
  // (Si el token ha caducado, el primer 401 de la API también manda al login: ver api.js.)
  if (!getToken()) return <Navigate to="/login" replace />

  // Logout: no hay endpoint en la API, basta con borrar el token.
  function logout() {
    removeToken()
    navigate('/login')
  }

  return (
    <>
      <header className="topbar">
        <strong>GameList</strong>
        <button type="button" onClick={logout}>Cerrar sesión</button>
      </header>
      <main className="games">
        <h1>Mis juegos</h1>
      </main>
    </>
  )
}
