import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { api, saveToken, validateCredentials } from './api.js'

// Página /login: formulario controlado que pide el token a la API.
export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({}) // errores de validación por campo
  const [error, setError] = useState('') // error que devuelve la API
  const [loading, setLoading] = useState(false)

  // Un solo manejador para los dos campos: usa el atributo name del input.
  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  async function handleSubmit(e) {
    e.preventDefault()
    // Primero se valida en el cliente; si hay errores, no se llama a la API.
    const found = validateCredentials(form)
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setLoading(true)
    setError('')
    try {
      const { token } = await api('/auth/login', { method: 'POST', body: form })
      saveToken(token)
      navigate('/') // al dashboard
    } catch (err) {
      setError(err.message)
      setLoading(false)
    }
  }

  return (
    <main className="auth">
      <h1>Iniciar sesión</h1>
      {/* Mensaje que deja el registro al terminar ("Cuenta creada…"). */}
      {location.state?.message && <p className="notice">{location.state.message}</p>}

      <form onSubmit={handleSubmit} noValidate>
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email"
          value={form.email} onChange={handleChange}
          aria-invalid={Boolean(errors.email)} aria-describedby="email-error" />
        {errors.email && <p id="email-error" className="field-error">{errors.email}</p>}

        <label htmlFor="password">Contraseña</label>
        <input id="password" name="password" type="password" autoComplete="current-password"
          value={form.password} onChange={handleChange}
          aria-invalid={Boolean(errors.password)} aria-describedby="password-error" />
        {errors.password && <p id="password-error" className="field-error">{errors.password}</p>}

        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" disabled={loading}>{loading ? 'Entrando...' : 'Entrar'}</button>
      </form>

      <p>¿No tienes cuenta? <Link to="/register">Regístrate</Link></p>
    </main>
  )
}
