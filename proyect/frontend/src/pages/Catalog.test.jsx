import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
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
    await screen.findByRole('heading', { name: 'PlayStation 5 Digital Edition' })
  })

  test('REQ-FE-10: pide los productos de la pestaña de la URL', async () => {
    renderWithProviders(routes, { route: '/catalogo/consolas' })
    expect(await screen.findByRole('heading', { name: 'PlayStation 5 Digital Edition' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Consolas' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'The Legend of Zelda: Tears of the Kingdom' })).not.toBeInTheDocument()
  })

  test('REQ-FE-10: en / se muestra la pestaña de videojuegos', async () => {
    renderWithProviders(routes, { route: '/' })
    expect(await screen.findByRole('heading', { name: 'The Legend of Zelda: Tears of the Kingdom' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Videojuegos' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'PlayStation 5 Digital Edition' })).not.toBeInTheDocument()
  })

  test('REQ-FE-10: cada tarjeta tiene imagen, nombre, precio, enlace al detalle y botón de añadir', async () => {
    renderWithProviders(routes, { route: '/catalogo/videojuegos' })
    await screen.findByRole('heading', { name: 'The Legend of Zelda: Tears of the Kingdom' })
    const zelda = within(card('The Legend of Zelda: Tears of the Kingdom'))

    expect(zelda.getByRole('img', { name: 'The Legend of Zelda: Tears of the Kingdom' })).toBeInTheDocument()
    expect(zelda.getByText(/59,99\s€/)).toBeInTheDocument()
    expect(zelda.getByRole('link', { name: 'The Legend of Zelda: Tears of the Kingdom' })).toHaveAttribute('href', '/productos/1')
    expect(zelda.getByRole('button', { name: 'Añadir al carrito' })).toBeEnabled()
  })

  test('REQ-FE-10: un producto con stock 0 muestra "Agotado" y el botón está desactivado', async () => {
    renderWithProviders(routes, { route: '/catalogo/videojuegos' })
    await screen.findByRole('heading', { name: 'God of War Ragnarök' })
    const agotado = within(card('God of War Ragnarök'))

    expect(agotado.getByText('Agotado')).toBeInTheDocument()
    expect(agotado.getByRole('button', { name: 'Añadir al carrito' })).toBeDisabled()
    expect(within(card('Mario Kart 8 Deluxe')).queryByText('Agotado')).not.toBeInTheDocument()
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

describe('REQ-FE-12: añadir al carrito desde el catálogo', () => {
  test('REQ-FE-12: "Añadir al carrito" guarda el producto y repetirlo suma la cantidad', async () => {
    renderWithProviders(routes, { route: '/catalogo/videojuegos' })
    await screen.findByRole('heading', { name: 'Mario Kart 8 Deluxe' })
    const add = within(card('Mario Kart 8 Deluxe')).getByRole('button', { name: 'Añadir al carrito' })
    await userEvent.click(add)
    await userEvent.click(add)
    expect(JSON.parse(localStorage.getItem('cart'))).toEqual([{ productId: 2, quantity: 2 }])
  })
})
