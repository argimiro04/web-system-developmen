import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { loginAs, renderApp } from './test/helpers.jsx'

// REQ-FE-16: comprobaciones de accesibilidad comunes a todas las páginas.
const pages = [
  { route: '/', heading: 'Bienvenido a Tienda Gamer' },
  { route: '/catalogo/videojuegos', heading: 'Videojuegos' },
  { route: '/catalogo/componentes-pc', heading: 'Componentes de PC' },
  { route: '/productos/1', heading: 'The Legend of Zelda: Tears of the Kingdom' },
  { route: '/carrito', heading: 'Carrito', cart: [{ productId: 1, quantity: 1 }], waitFor: 'Pagar (simulado)' },
  { route: '/login', heading: 'Iniciar sesión' },
  { route: '/register', heading: 'Crear cuenta' },
  { route: '/pedidos', heading: 'Mis pedidos', as: 'customer', waitFor: 'Pedido #1' },
  { route: '/admin', heading: 'Panel de productos', as: 'admin', waitFor: 'Nuevo producto' },
  { route: '/no-existe', heading: 'Página no encontrada' },
]

async function openPage({ route, heading, cart, as, waitFor }) {
  if (cart) localStorage.setItem('cart', JSON.stringify(cart))
  if (as) await loginAs(as)
  renderApp({ route })
  await screen.findByRole('heading', { level: 1, name: heading })
  if (waitFor) await screen.findByText(waitFor)
}

describe('REQ-FE-16: accesibilidad en todas las páginas', () => {
  test.each(pages)('REQ-FE-16: $route tiene un solo <main> y un solo h1', async (page) => {
    await openPage(page)
    expect(screen.getAllByRole('main')).toHaveLength(1)
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
  })

  test.each(pages)('REQ-FE-16: en $route todas las imágenes tienen alt', async (page) => {
    await openPage(page)
    for (const img of document.querySelectorAll('img')) {
      expect(img.getAttribute('alt')?.trim()).toBeTruthy()
    }
  })

  test.each(pages)('REQ-FE-16: en $route cada campo de formulario tiene su etiqueta', async (page) => {
    await openPage(page)
    for (const field of document.querySelectorAll('input, select, textarea')) {
      const labelled = field.labels?.length > 0 || field.getAttribute('aria-label')
      expect(labelled, `${field.outerHTML} no tiene etiqueta`).toBeTruthy()
    }
  })

  test('REQ-FE-16: el primer elemento enfocable es un enlace para saltar al contenido', async () => {
    renderApp({ route: '/' })
    await userEvent.tab()
    const skip = screen.getByRole('link', { name: 'Saltar al contenido' })
    expect(skip).toHaveFocus()
    expect(skip).toHaveAttribute('href', '#contenido')
    expect(screen.getByRole('main')).toHaveAttribute('id', 'contenido')
  })

  test('REQ-FE-16: el admin incluye en el formulario de producto todos los campos etiquetados', async () => {
    await openPage(pages.find((p) => p.route === '/admin'))
    await userEvent.click(screen.getByRole('button', { name: 'Nuevo producto' }))
    for (const field of document.querySelectorAll('input, select, textarea')) {
      expect(field.labels?.length > 0 || field.getAttribute('aria-label')).toBeTruthy()
    }
  })
})
