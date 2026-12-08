import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import ErrorMessage from '../components/ErrorMessage.jsx'
import FormField from '../components/FormField.jsx'
import Loading from '../components/Loading.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useForm } from '../hooks/useForm.js'
import { safeRedirect } from '../utils/redirect.js'
import { fromDetails, validateLogin } from '../utils/validation.js'
import './Auth.css'

// REQ-FE-04: login. Tras entrar se vuelve a la página que se pedía (REQ-FE-03).
export default function Login() {
  const { user, loading, login } = useAuth()
  const location = useLocation()
  const from = safeRedirect(location.state?.from)
  const [submitError, setSubmitError] = useState(null)
  const { values, errors, setErrors, submitting, handleChange, submit } = useForm(
    { email: '', password: '' },
    validateLogin,
  )

  if (loading) return <Loading />
  // Con sesión iniciada (también justo después de entrar) se va al destino.
  if (user) return <Navigate to={from} replace />

  function handleSubmit(event) {
    event.preventDefault()
    setSubmitError(null)
    submit(
      ({ email, password }) => login({ email: email.trim(), password }),
      (error) => {
        if (error.status === 400) setErrors(fromDetails(error.details))
        setSubmitError(error)
      },
    )
  }

  return (
    <section className="auth-page">
      <h1>Iniciar sesión</h1>
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <FormField
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          value={values.email}
          onChange={handleChange}
          error={errors.email}
        />
        <FormField
          id="password"
          label="Contraseña"
          type="password"
          autoComplete="current-password"
          value={values.password}
          onChange={handleChange}
          error={errors.password}
        />
        <ErrorMessage error={submitError} />
        <button type="submit" className="button button--primary" disabled={submitting}>
          {submitting ? 'Entrando…' : 'Iniciar sesión'}
        </button>
      </form>
      <p className="auth-switch">
        ¿No tienes cuenta?{' '}
        <Link to="/register" state={location.state}>
          Regístrate
        </Link>
      </p>
    </section>
  )
}
