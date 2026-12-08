import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route } from 'react-router-dom'
import { describe, expect, test } from 'vitest'
import { db } from '../api/mocks/data.js'
import { renderWithProviders } from '../test/helpers.jsx'
import ProductDetail from './ProductDetail.jsx'

const routes = [<Route key="detail" path="/productos/:id" element={<ProductDetail />} />]

function optionValues() {
  const select = screen.getByLabelText('Cantidad')
  return within(select)
    .getAllByRole('option')
    .map((option) => option.value)
}

describe('REQ-FE-11: detalle de producto', () => {
  test('REQ-FE-11: muestra el estado de carga mientras llega el producto', async () => {
    renderWithProviders(routes, { route: '/productos/1' })
    expect(screen.getByRole('status')).toHaveTextContent('Cargando')
    await screen.findByRole('heading', { name: 'The Legend of Zelda: Tears of the Kingdom' })
  })

  test('REQ-FE-11: muestra imagen, nombre, categoría, descripción, precio y stock', async () => {
    renderWithProviders(routes, { route: '/productos/1' })

    expect(await screen.findByRole('heading', { level: 1, name: 'The Legend of Zelda: Tears of the Kingdom' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'The Legend of Zelda: Tears of the Kingdom' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Videojuegos' })).toHaveAttribute('href', '/catalogo/videojuegos')
    expect(screen.getByText('Aventura de mundo abierto por los cielos y las profundidades de Hyrule. Para Nintendo Switch.')).toBeInTheDocument()
    expect(screen.getByText(/59,99\s€/)).toBeInTheDocument()
    expect(screen.getByText('25 disponibles')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Añadir al carrito' })).toBeEnabled()
  })

  test('REQ-FE-11: con stock de sobra, el selector de cantidad va de 1 a 10', async () => {
    renderWithProviders(routes, { route: '/productos/1' })
    await screen.findByRole('heading', { name: 'The Legend of Zelda: Tears of the Kingdom' })
    expect(optionValues()).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'])
    expect(screen.getByLabelText('Cantidad')).toHaveValue('1')
  })

  test('REQ-FE-11: con poco stock, el selector llega solo hasta el stock', async () => {
    renderWithProviders(routes, { route: '/productos/8' })
    await screen.findByRole('heading', { name: 'NVIDIA GeForce RTX 4070 SUPER' })
    expect(optionValues()).toEqual(['1', '2', '3', '4'])
  })

  test('REQ-FE-11: un producto agotado muestra "Agotado", sin selector y con el botón desactivado', async () => {
    renderWithProviders(routes, { route: '/productos/3' })
    await screen.findByRole('heading', { name: 'God of War Ragnarök' })
    expect(screen.getByText('Agotado')).toBeInTheDocument()
    expect(screen.queryByLabelText('Cantidad')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Añadir al carrito' })).toBeDisabled()
  })

  test.each(['/productos/999', '/productos/abc'])(
    'REQ-FE-11: %s (404) muestra "Producto no encontrado" con enlace al catálogo',
    async (route) => {
      renderWithProviders(routes, { route })
      expect(await screen.findByRole('heading', { name: 'Producto no encontrado' })).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Volver al catálogo' })).toHaveAttribute('href', '/')
    },
  )

  test('REQ-FE-05: la descripción se pinta como texto, no como HTML', async () => {
    db.products[0].description = '<img src=x onerror="alert(1)"><b>negrita</b>'
    renderWithProviders(routes, { route: '/productos/1' })
    expect(await screen.findByText('<img src=x onerror="alert(1)"><b>negrita</b>')).toBeInTheDocument()
    expect(document.querySelector('b')).toBeNull()
  })
})

describe('REQ-FE-12: añadir al carrito desde el detalle', () => {
  test('REQ-FE-12: añade la cantidad elegida y lo confirma', async () => {
    renderWithProviders(routes, { route: '/productos/1' })
    await screen.findByRole('heading', { name: 'The Legend of Zelda: Tears of the Kingdom' })
    await userEvent.selectOptions(screen.getByLabelText('Cantidad'), '3')
    await userEvent.click(screen.getByRole('button', { name: 'Añadir al carrito' }))

    expect(JSON.parse(localStorage.getItem('cart'))).toEqual([{ productId: 1, quantity: 3 }])
    expect(screen.getByRole('status')).toHaveTextContent('Añadido al carrito')
  })

  test('REQ-FE-12: si ya está el máximo en el carrito, lo avisa y no suma', async () => {
    localStorage.setItem('cart', JSON.stringify([{ productId: 8, quantity: 4 }]))
    renderWithProviders(routes, { route: '/productos/8' })
    await screen.findByRole('heading', { name: 'NVIDIA GeForce RTX 4070 SUPER' })
    await userEvent.click(screen.getByRole('button', { name: 'Añadir al carrito' }))

    expect(JSON.parse(localStorage.getItem('cart'))).toEqual([{ productId: 8, quantity: 4 }])
    expect(screen.getByRole('status')).toHaveTextContent('Ya tienes en el carrito el máximo disponible')
  })
})
