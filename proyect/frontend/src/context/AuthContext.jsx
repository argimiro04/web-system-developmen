// 🔒 Estado de la sesión (REQ-FE-04) y cierre automático ante un 401 (REQ-FE-03).
// El token lo guarda y lo envía client.js; aquí solo se decide cuándo guardarlo o borrarlo.

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import * as authApi from '../api/auth.js'
import { AUTH_LOGOUT_EVENT, tokenStorage } from '../api/client.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  // Con un token guardado hay que preguntar a /me antes de decidir si hay sesión.
  const [loading, setLoading] = useState(() => Boolean(tokenStorage.get()))

  useEffect(() => {
    if (!tokenStorage.get()) return undefined
    let active = true
    authApi
      .me()
      .then((me) => active && setUser(me))
      .catch(() => active && setUser(null)) // si es un 401, client.js ya ha borrado el token
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [])

  // client.js emite este evento cuando una petición con token recibe un 401.
  useEffect(() => {
    const onLogout = () => {
      setUser(null)
      navigate('/login', { replace: true })
    }
    window.addEventListener(AUTH_LOGOUT_EVENT, onLogout)
    return () => window.removeEventListener(AUTH_LOGOUT_EVENT, onLogout)
  }, [navigate])

  const login = useCallback(async ({ email, password }) => {
    const { token, user: loggedUser } = await authApi.login({ email, password })
    tokenStorage.set(token)
    setUser(loggedUser)
    return loggedUser
  }, [])

  // Tras registrarse se inicia sesión con las mismas credenciales.
  const register = useCallback(
    async ({ name, email, password }) => {
      await authApi.register({ name, email, password })
      return login({ email, password })
    },
    [login],
  )

  // Logout en el cliente: con JWT sin estado no hay endpoint. El carrito se conserva.
  const logout = useCallback(() => {
    tokenStorage.clear()
    setUser(null)
    navigate('/login')
  }, [navigate])

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'admin',
      login,
      register,
      logout,
    }),
    [user, loading, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components -- el hook va junto a su contexto
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth debe usarse dentro de <AuthProvider>')
  return context
}
