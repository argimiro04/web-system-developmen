import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { db } from '../api/mocks/data.js'
import { loginAs, renderApp } from '../test/helpers.jsx'

function rowOf(name) {
  return screen.getByRole('cell', { name }).closest('tr')
}

function productRows() {
  // La primera fila es la cabecera.
  return within(screen.getByRole('table')).getAllByRole('row').slice(1)
}

async function openAdmin() {
  await loginAs('admin')
  renderApp({ route: '/admin' })
  await screen.findByRole('table')
}

describe('REQ-FE-07: panel de admin (CRUD)', () => {
  beforeEach(() => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  test('REQ-FE-07: lista todos los productos con categoría, precio y stock', async () => {
    await openAdmin()
    expect(productRows()).toHaveLength(db.products.length)
    const nebula = within(rowOf('PlayStation 5 Digital Edition'))
    expect(nebula.getByText('Consolas')).toBeInTheDocument()
    expect(nebula.getByText(/499,99\s€/)).toBeInTheDocument()
    expect(nebula.getByText('5')).toBeInTheDocument()
  })

  test('REQ-FE-07: se puede filtrar por categoría', async () => {
    await openAdmin()
    await userEvent.selectOptions(screen.getByLabelText('Filtrar por categoría'), 'consolas')

    expect(await screen.findByRole('cell', { name: 'Nintendo Switch 2' })).toBeInTheDocument()
    expect(productRows()).toHaveLength(3)
    expect(screen.queryByRole('cell', { name: 'The Legend of Zelda: Tears of the Kingdom' })).not.toBeInTheDocument()
  })

  test('REQ-FE-07: crear un producto lo añade a la lista sin recargar y envía el precio en céntimos', async () => {
    await openAdmin()
    await userEvent.click(screen.getByRole('button', { name: 'Nuevo producto' }))
    await userEvent.selectOptions(screen.getByLabelText('Categoría'), 'componentes-pc')
    await userEvent.type(screen.getByLabelText('Nombre'), 'Fuente Volt 850W')
    await userEvent.type(screen.getByLabelText('Descripción'), 'Fuente modular 80 Plus Gold.')
    await userEvent.type(screen.getByLabelText('Precio (€)'), '25,50')
    await userEvent.type(screen.getByLabelText('Stock'), '3')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(await screen.findByRole('cell', { name: 'Fuente Volt 850W' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Nombre')).not.toBeInTheDocument()
    expect(screen.getByText('Producto creado')).toBeInTheDocument()
    expect(db.products.find((p) => p.name === 'Fuente Volt 850W')).toMatchObject({
      category: 'componentes-pc',
      price_cents: 2550,
      stock: 3,
    })
  })

  test('REQ-FE-06: con errores en el formulario no se llama a la API', async () => {
    await openAdmin()
    const before = db.products.length
    await userEvent.click(screen.getByRole('button', { name: 'Nuevo producto' }))
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(screen.getByText('La descripción es obligatoria')).toBeInTheDocument()
    expect(db.products).toHaveLength(before)
  })

  test('REQ-FE-07: editar un producto (incluido el stock) actualiza la fila', async () => {
    await openAdmin()
    await userEvent.click(within(rowOf('PlayStation 5 Digital Edition')).getByRole('button', { name: 'Editar PlayStation 5 Digital Edition' }))

    const stock = screen.getByLabelText('Stock')
    await userEvent.clear(stock)
    await userEvent.type(stock, '9')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(await screen.findByText('Producto actualizado')).toBeInTheDocument()
    expect(within(rowOf('PlayStation 5 Digital Edition')).getByText('9')).toBeInTheDocument()
    expect(db.products.find((p) => p.name === 'PlayStation 5 Digital Edition').stock).toBe(9)
  })

  test('REQ-FE-07: "Cancelar" cierra el formulario sin guardar', async () => {
    await openAdmin()
    await userEvent.click(within(rowOf('PlayStation 5 Digital Edition')).getByRole('button', { name: 'Editar PlayStation 5 Digital Edition' }))
    await userEvent.clear(screen.getByLabelText('Nombre'))
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(screen.queryByLabelText('Nombre')).not.toBeInTheDocument()
    expect(rowOf('PlayStation 5 Digital Edition')).toBeInTheDocument()
  })

  test('REQ-FE-07: borrar pide confirmación y quita el producto de la lista', async () => {
    await openAdmin()
    await userEvent.click(screen.getByRole('button', { name: 'Borrar Mario Kart 8 Deluxe' }))

    expect(window.confirm).toHaveBeenCalledWith(expect.stringContaining('Mario Kart 8 Deluxe'))
    expect(await screen.findByText('Producto borrado')).toBeInTheDocument()
    expect(screen.queryByRole('cell', { name: 'Mario Kart 8 Deluxe' })).not.toBeInTheDocument()
    expect(db.products.some((p) => p.name === 'Mario Kart 8 Deluxe')).toBe(false)
  })

  test('REQ-FE-07: si se cancela la confirmación, no se borra', async () => {
    window.confirm.mockReturnValue(false)
    await openAdmin()
    await userEvent.click(screen.getByRole('button', { name: 'Borrar Mario Kart 8 Deluxe' }))

    expect(rowOf('Mario Kart 8 Deluxe')).toBeInTheDocument()
    expect(db.products.some((p) => p.name === 'Mario Kart 8 Deluxe')).toBe(true)
  })

  test('REQ-FE-07: un 409 (producto con ventas) muestra el mensaje y el producto sigue en la lista', async () => {
    await openAdmin()
    const sold = db.products.find((p) => p.id === db.orders[0].items[0].product_id)
    await userEvent.click(screen.getByRole('button', { name: `Borrar ${sold.name}` }))

    expect(await screen.findByRole('alert')).toHaveTextContent('No se puede borrar un producto que ya se ha vendido')
    expect(rowOf(sold.name)).toBeInTheDocument()
  })
})
