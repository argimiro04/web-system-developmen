import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { tokenStorage } from './api/client.js'
import { loginAs, renderApp } from './test/helpers.jsx'

function nav() {
  return within(screen.getByRole('navigation', { name: 'Principal' }))
}

describe('REQ-FE-02: rutas de la app', () => {
  test.each([
    ['/', 'Bienvenido a Tienda Gamer'],
    ['/catalogo/videojuegos', 'Videojuegos'],
    ['/catalogo/consolas', 'Consolas'],
    ['/catalogo/componentes-pc', 'Componentes de PC'],
    ['/productos/5', 'PlayStation 5 Digital Edition'],
    ['/carrito', 'Carrito'],
    ['/login', 'Iniciar sesión'],
    ['/register', 'Crear cuenta'],
  ])('REQ-FE-02: %s pinta su página', async (route, heading) => {
    renderApp({ route })
    expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeInTheDocument()
  })

  test('REQ-FE-02: /pedidos pinta Mis pedidos con sesión iniciada', async () => {
    await loginAs('customer')
    renderApp({ route: '/pedidos' })
    expect(await screen.findByRole('heading', { level: 1, name: 'Mis pedidos' })).toBeInTheDocument()
  })

  test('REQ-FE-02: /admin pinta el panel de productos para un admin', async () => {
    await loginAs('admin')
    renderApp({ route: '/admin' })
    expect(await screen.findByRole('heading', { level: 1, name: 'Panel de productos' })).toBeInTheDocument()
  })

  test('REQ-FE-03: /pedidos sin sesión lleva al login dentro de la app', async () => {
    renderApp({ route: '/pedidos' })
    expect(await screen.findByRole('heading', { level: 1, name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent('/login')
  })

  test.each(['/ruta/inventada', '/catalogo/xxx'])(
    'REQ-FE-02: %s muestra la 404 con enlace al catálogo',
    async (route) => {
      renderApp({ route })
      expect(await screen.findByRole('heading', { name: 'Página no encontrada' })).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Volver al inicio' })).toHaveAttribute('href', '/')
    },
  )
})

describe('REQ-FE-02: barra de navegación', () => {
  test('REQ-FE-02: muestra las pestañas del catálogo y el carrito', () => {
    renderApp()
    expect(nav().getByRole('link', { name: 'Videojuegos' })).toHaveAttribute('href', '/catalogo/videojuegos')
    expect(nav().getByRole('link', { name: 'Consolas' })).toHaveAttribute('href', '/catalogo/consolas')
    expect(nav().getByRole('link', { name: 'Componentes de PC' })).toHaveAttribute(
      'href',
      '/catalogo/componentes-pc',
    )
    expect(nav().getByRole('link', { name: /Carrito/ })).toHaveAttribute('href', '/carrito')
  })

  test.each([
    ['/catalogo/consolas', 'Consolas'],
    ['/catalogo/videojuegos', 'Videojuegos'],
  ])('REQ-FE-02: en %s la pestaña activa es %s', (route, tab) => {
    renderApp({ route })
    expect(nav().getByRole('link', { name: tab })).toHaveAttribute('aria-current', 'page')
    expect(nav().getByRole('link', { name: 'Componentes de PC' })).not.toHaveAttribute('aria-current')
  })

  test('REQ-FE-02: sin sesión muestra "Iniciar sesión" y "Registrarse"', () => {
    renderApp()
    expect(nav().getByRole('link', { name: 'Iniciar sesión' })).toHaveAttribute('href', '/login')
    expect(nav().getByRole('link', { name: 'Registrarse' })).toHaveAttribute('href', '/register')
    expect(nav().queryByRole('link', { name: 'Mis pedidos' })).not.toBeInTheDocument()
    expect(nav().queryByRole('button', { name: 'Salir' })).not.toBeInTheDocument()
    expect(nav().queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument()
  })

  test('REQ-FE-02: un customer ve "Mis pedidos" y "Salir", pero no "Admin"', async () => {
    await loginAs('customer')
    renderApp()
    expect(await nav().findByRole('link', { name: 'Mis pedidos' })).toHaveAttribute('href', '/pedidos')
    expect(nav().getByRole('button', { name: 'Salir' })).toBeInTheDocument()
    expect(nav().queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument()
    expect(nav().queryByRole('link', { name: 'Iniciar sesión' })).not.toBeInTheDocument()
  })

  test('REQ-FE-02: un admin ve además "Admin"', async () => {
    await loginAs('admin')
    renderApp()
    expect(await nav().findByRole('link', { name: 'Admin' })).toHaveAttribute('href', '/admin')
    expect(nav().getByRole('link', { name: 'Mis pedidos' })).toBeInTheDocument()
  })

  test('REQ-FE-04: "Salir" cierra la sesión y lleva a /login', async () => {
    await loginAs('customer')
    renderApp({ route: '/catalogo/consolas' })
    await userEvent.click(await nav().findByRole('button', { name: 'Salir' }))

    expect(tokenStorage.get()).toBeNull()
    expect(screen.getByTestId('location')).toHaveTextContent('/login')
    expect(nav().getByRole('link', { name: 'Iniciar sesión' })).toBeInTheDocument()
  })
})
