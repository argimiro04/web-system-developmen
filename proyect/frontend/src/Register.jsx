import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api, validateCredentials } from './api.js'

// Página /register: crea la cuenta y manda al login (el registro no devuelve token).
export default function Register() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({}) // errores de validación por campo
  const [error, setError] = useState('') // error que devuelve la API (p. ej. email repetido)
  const [loading, setLoading] = useState(false)

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  async function handleSubmit(e) {
    e.preventDefault()
    const found = validateCredentials(form)
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setLoading(true)
    setError('')
    try {
      await api('/auth/register', { method: 'POST', body: form })
      // El state viaja con la navegación y el login lo muestra como aviso.
      navigate('/login', { state: { message: 'Cuenta creada. Ya puedes iniciar sesión.' } })
    } catch (err) {
      setError(err.message)
      setLoading(false)
    }
  }

  return (
    <main className="auth">
      <h1>Crear cuenta</h1>

      <form onSubmit={handleSubmit} noValidate>
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email"
          value={form.email} onChange={handleChange}
          aria-invalid={Boolean(errors.email)} aria-describedby="email-error" />
        {errors.email && <p id="email-error" className="field-error">{errors.email}</p>}

        <label htmlFor="password">Contraseña</label>
        <input id="password" name="password" type="password" autoComplete="new-password"
          value={form.password} onChange={handleChange}
          aria-invalid={Boolean(errors.password)} aria-describedby="password-hint password-error" />
        <p id="password-hint" className="hint">Mínimo 8 caracteres, con mayúscula, minúscula y número.</p>
        {errors.password && <p id="password-error" className="field-error">{errors.password}</p>}

        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" disabled={loading}>{loading ? 'Creando cuenta...' : 'Crear cuenta'}</button>
      </form>

      <p>¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link></p>
    </main>
  )
}
