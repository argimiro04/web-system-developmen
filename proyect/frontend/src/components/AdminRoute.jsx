import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import ProtectedRoute from './ProtectedRoute.jsx'

// 🔒 REQ-FE-03: solo admin. Sin sesión → /login; un customer → catálogo.
// El backend responde 403 de todos modos (REQ-AUTH-09).
function RequireAdmin({ children }) {
  const { isAdmin } = useAuth()
  if (!isAdmin) return <Navigate to="/" replace />
  return children ?? <Outlet />
}

export default function AdminRoute({ children }) {
  return (
    <ProtectedRoute>
      <RequireAdmin>{children}</RequireAdmin>
    </ProtectedRoute>
  )
}
