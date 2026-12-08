import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route } from 'react-router-dom'
import { describe, expect, test } from 'vitest'
import { tokenStorage } from '../api/client.js'
import { MOCK_USERS } from '../api/mocks/data.js'
import { renderWithProviders } from '../test/helpers.jsx'
import Register from './Register.jsx'

const routes = [
  <Route key="home" path="/" element={<p>Inicio</p>} />,
  <Route key="login" path="/login" element={<p>Login</p>} />,
  <Route key="register" path="/register" element={<Register />} />,
]

async function fillAndSubmit({ name, email, password }) {
  if (name) await userEvent.type(await screen.findByLabelText('Nombre'), name)
  if (email) await userEvent.type(screen.getByLabelText('Email'), email)
  if (password) await userEvent.type(screen.getByLabelText('Contraseña'), password)
  await userEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }))
}

describe('REQ-FE-04: página de registro', () => {
  test('REQ-FE-04: un registro correcto inicia sesión y va al catálogo', async () => {
    renderWithProviders(routes, { route: '/register' })
    await fillAndSubmit({ name: 'Ana', email: 'ana@tienda.test', password: 'Segura123' })

    expect(await screen.findByText('Inicio')).toBeInTheDocument()
    expect(tokenStorage.get()).toEqual(expect.any(String))
  })

  test('REQ-FE-04: un 409 (email repetido) se muestra junto al campo email', async () => {
    renderWithProviders(routes, { route: '/register' })
    await fillAndSubmit({ name: 'Otro', email: MOCK_USERS.customer.email, password: 'Segura123' })

    const email = await screen.findByLabelText('Email')
    await screen.findByText('El email ya está registrado')
    expect(email).toHaveAttribute('aria-invalid', 'true')
    expect(email).toHaveAccessibleDescription('El email ya está registrado')
    expect(tokenStorage.get()).toBeNull()
  })

  test('REQ-FE-04: tiene enlace al login', async () => {
    renderWithProviders(routes, { route: '/register' })
    expect(await screen.findByRole('link', { name: /inicia sesión/i })).toHaveAttribute('href', '/login')
  })
})

describe('REQ-FE-06: validación del registro en el cliente', () => {
  test('REQ-FE-06: una contraseña débil muestra la regla que falla y no envía', async () => {
    renderWithProviders(routes, { route: '/register' })
    await fillAndSubmit({ name: 'Ana', email: 'ana@tienda.test', password: 'segura123' })

    const password = screen.getByLabelText('Contraseña')
    expect(password).toHaveAttribute('aria-invalid', 'true')
    expect(password).toHaveAccessibleDescription(expect.stringContaining('una mayúscula'))
    expect(tokenStorage.get()).toBeNull()
    expect(screen.queryByText('Inicio')).not.toBeInTheDocument()
  })

  test('REQ-FE-06: con todo vacío marca los tres campos', async () => {
    renderWithProviders(routes, { route: '/register' })
    await fillAndSubmit({})

    for (const label of ['Nombre', 'Email', 'Contraseña']) {
      expect(screen.getByLabelText(label)).toHaveAttribute('aria-invalid', 'true')
    }
  })

  test('REQ-FE-06: el error de un campo desaparece al corregirlo', async () => {
    renderWithProviders(routes, { route: '/register' })
    await fillAndSubmit({ name: 'Ana', email: 'mal', password: 'Segura123' })
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')

    await userEvent.type(screen.getByLabelText('Email'), '@tienda.test')
    expect(screen.getByLabelText('Email')).not.toHaveAttribute('aria-invalid', 'true')
  })

  test('REQ-FE-06: se explican los requisitos de la contraseña antes de escribir', async () => {
    renderWithProviders(routes, { route: '/register' })
    expect(await screen.findByLabelText('Contraseña')).toHaveAccessibleDescription(
      expect.stringContaining('8 caracteres'),
    )
  })
})
