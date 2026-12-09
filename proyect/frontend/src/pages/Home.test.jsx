import { screen, within } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { renderApp } from '../test/helpers.jsx'

describe('REQ-FE-02: página de inicio', () => {
  test('REQ-FE-02: / muestra la bienvenida', () => {
    renderApp({ route: '/' })
    expect(screen.getByRole('heading', { level: 1, name: 'Bienvenido a Tienda Gamer' })).toBeInTheDocument()
  })

  test.each([
    ['Videojuegos', '/catalogo/videojuegos'],
    ['Consolas', '/catalogo/consolas'],
    ['Componentes de PC', '/catalogo/componentes-pc'],
  ])('REQ-FE-02: tiene un enlace a la sección %s', (name, href) => {
    renderApp({ route: '/' })
    const main = within(screen.getByRole('main'))
    expect(main.getByRole('link', { name: new RegExp(name) })).toHaveAttribute('href', href)
  })

  test('REQ-FE-02: el nombre de la tienda en la barra lleva al inicio', () => {
    renderApp({ route: '/catalogo/consolas' })
    const nav = within(screen.getByRole('navigation', { name: 'Principal' }))
    expect(nav.getByRole('link', { name: 'Tienda Gamer' })).toHaveAttribute('href', '/')
  })

  test('REQ-FE-02: en el inicio no hay ninguna pestaña activa', () => {
    renderApp({ route: '/' })
    const nav = within(screen.getByRole('navigation', { name: 'Principal' }))
    for (const tab of ['Videojuegos', 'Consolas', 'Componentes de PC']) {
      expect(nav.getByRole('link', { name: tab })).not.toHaveAttribute('aria-current')
    }
  })
})
