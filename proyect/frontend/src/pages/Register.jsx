import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import ErrorMessage from '../components/ErrorMessage.jsx'
import FormField from '../components/FormField.jsx'
import Loading from '../components/Loading.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useForm } from '../hooks/useForm.js'
import { safeRedirect } from '../utils/redirect.js'
import { fromDetails, validateRegister } from '../utils/validation.js'
import './Auth.css'

const PASSWORD_HINT = 'Mínimo 8 caracteres (máximo 72), con al menos una mayúscula, una minúscula y un número.'

// REQ-FE-04: registro; al terminar inicia sesión y vuelve al catálogo (o a la página pedida).
export default function Register() {
  const { user, loading, register } = useAuth()
  const location = useLocation()
  const from = safeRedirect(location.state?.from)
  const [submitError, setSubmitError] = useState(null)
  const { values, errors, setErrors, submitting, handleChange, submit } = useForm(
    { name: '', email: '', password: '' },
    validateRegister,
  )

  if (loading) return <Loading />
  if (user) return <Navigate to={from} replace />

  function handleSubmit(event) {
    event.preventDefault()
    setSubmitError(null)
    submit(
      ({ name, email, password }) => register({ name: name.trim(), email: email.trim(), password }),
      (error) => {
        if (error.status === 409) setErrors({ email: error.message })
        else if (error.status === 400 && error.details.length) setErrors(fromDetails(error.details))
        else setSubmitError(error)
      },
    )
  }

  return (
    <section className="auth-page">
      <h1>Crear cuenta</h1>
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <FormField
          id="name"
          label="Nombre"
          autoComplete="name"
          maxLength={100}
          value={values.name}
          onChange={handleChange}
          error={errors.name}
        />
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
          autoComplete="new-password"
          value={values.password}
          onChange={handleChange}
          error={errors.password}
          hint={PASSWORD_HINT}
        />
        <ErrorMessage error={submitError} />
        <button type="submit" className="button button--primary" disabled={submitting}>
          {submitting ? 'Creando cuenta…' : 'Crear cuenta'}
        </button>
      </form>
      <p className="auth-switch">
        ¿Ya tienes cuenta?{' '}
        <Link to="/login" state={location.state}>
          Inicia sesión
        </Link>
      </p>
    </section>
  )
}
