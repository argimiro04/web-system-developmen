import { screen, within } from '@testing-library/react'
import { Route } from 'react-router-dom'
import { describe, expect, test } from 'vitest'
import { db } from '../api/mocks/data.js'
import { renderWithProviders } from '../test/helpers.jsx'
import Catalog from './Catalog.jsx'

const routes = [
  <Route key="home" path="/" element={<Catalog />} />,
  <Route key="tab" path="/catalogo/:categoria" element={<Catalog />} />,
]

function card(name) {
  return screen.getByRole('heading', { name }).closest('article')
}

describe('REQ-FE-10: catálogo por pestañas', () => {
  test('REQ-FE-10: muestra el estado de carga mientras llegan los productos', async () => {
    renderWithProviders(routes, { route: '/catalogo/consolas' })
    expect(screen.getByRole('status')).toHaveTextContent('Cargando')
    await screen.findByRole('heading', { name: 'Nébula X' })
  })

  test('REQ-FE-10: pide los productos de la pestaña de la URL', async () => {
    renderWithProviders(routes, { route: '/catalogo/consolas' })
    expect(await screen.findByRole('heading', { name: 'Nébula X' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Consolas' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Leyendas del Abismo' })).not.toBeInTheDocument()
  })

  test('REQ-FE-10: en / se muestra la pestaña de videojuegos', async () => {
    renderWithProviders(routes, { route: '/' })
    expect(await screen.findByRole('heading', { name: 'Leyendas del Abismo' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Videojuegos' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Nébula X' })).not.toBeInTheDocument()
  })

  test('REQ-FE-10: cada tarjeta tiene imagen, nombre, precio, enlace al detalle y botón de añadir', async () => {
    renderWithProviders(routes, { route: '/catalogo/videojuegos' })
    await screen.findByRole('heading', { name: 'Leyendas del Abismo' })
    const leyendas = within(card('Leyendas del Abismo'))

    expect(leyendas.getByRole('img', { name: 'Leyendas del Abismo' })).toBeInTheDocument()
    expect(leyendas.getByText(/59,99\s€/)).toBeInTheDocument()
    expect(leyendas.getByRole('link', { name: 'Leyendas del Abismo' })).toHaveAttribute('href', '/productos/1')
    expect(leyendas.getByRole('button', { name: 'Añadir al carrito' })).toBeEnabled()
  })

  test('REQ-FE-10: un producto con stock 0 muestra "Agotado" y el botón está desactivado', async () => {
    renderWithProviders(routes, { route: '/catalogo/videojuegos' })
    await screen.findByRole('heading', { name: 'Crónicas de Hierro' })
    const agotado = within(card('Crónicas de Hierro'))

    expect(agotado.getByText('Agotado')).toBeInTheDocument()
    expect(agotado.getByRole('button', { name: 'Añadir al carrito' })).toBeDisabled()
    expect(within(card('Turbo Karts Arena')).queryByText('Agotado')).not.toBeInTheDocument()
  })

  test('REQ-FE-10: una sección sin productos muestra "No hay productos en esta sección"', async () => {
    db.products = db.products.filter((p) => p.category !== 'consolas')
    renderWithProviders(routes, { route: '/catalogo/consolas' })
    expect(await screen.findByText('No hay productos en esta sección')).toBeInTheDocument()
  })

  test('REQ-FE-02: una pestaña desconocida muestra la 404', async () => {
    renderWithProviders(routes, { route: '/catalogo/xxx' })
    expect(screen.getByRole('heading', { name: 'Página no encontrada' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver al catálogo' })).toHaveAttribute('href', '/')
  })
})
