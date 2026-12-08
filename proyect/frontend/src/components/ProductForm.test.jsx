import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test, vi } from 'vitest'
import { ApiError } from '../api/client.js'
import ProductForm from './ProductForm.jsx'

async function fillValid() {
  await userEvent.selectOptions(screen.getByLabelText('Categoría'), 'consolas')
  await userEvent.type(screen.getByLabelText('Nombre'), 'Xbox Series S 512 GB')
  await userEvent.type(screen.getByLabelText('Descripción'), 'Consola de prueba.')
  await userEvent.type(screen.getByLabelText('Precio (€)'), '199,90')
  await userEvent.type(screen.getByLabelText('Stock'), '7')
}

describe('REQ-FE-06: formulario de producto', () => {
  test('REQ-FE-16: cada campo tiene su etiqueta', () => {
    render(<ProductForm title="Nuevo producto" onSubmit={vi.fn()} onCancel={vi.fn()} />)
    for (const label of ['Categoría', 'Nombre', 'Descripción', 'Precio (€)', 'Stock', 'URL de la imagen']) {
      expect(screen.getByLabelText(label)).toBeInTheDocument()
    }
  })

  test('REQ-FE-06: con errores no se envía y cada mensaje va junto a su campo', async () => {
    const onSubmit = vi.fn()
    render(<ProductForm title="Nuevo producto" onSubmit={onSubmit} onCancel={vi.fn()} />)
    await userEvent.type(screen.getByLabelText('Precio (€)'), '12,345')
    await userEvent.type(screen.getByLabelText('URL de la imagen'), 'http://inseguro.example.com/a.png')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.getByLabelText('Precio (€)')).toHaveAccessibleDescription(
      'El precio debe ser mayor que 0, con hasta 2 decimales',
    )
    expect(screen.getByLabelText('URL de la imagen')).toHaveAccessibleDescription(
      expect.stringContaining('La imagen debe ser una URL https'),
    )
    expect(screen.getByLabelText('Nombre')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('Categoría')).toHaveAttribute('aria-invalid', 'true')
  })

  test('REQ-FE-07: con datos válidos envía el producto con el precio en céntimos', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined)
    render(<ProductForm title="Nuevo producto" onSubmit={onSubmit} onCancel={vi.fn()} />)
    await fillValid()
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(onSubmit).toHaveBeenCalledWith({
      category: 'consolas',
      name: 'Xbox Series S 512 GB',
      description: 'Consola de prueba.',
      price_cents: 19990,
      stock: 7,
      image_url: null,
    })
  })

  test('REQ-FE-07: al editar, el formulario viene relleno con el precio en euros', () => {
    const product = {
      id: 5,
      category: 'consolas',
      name: 'PlayStation 5 Digital Edition',
      description: 'Consola PS5 sin lector de discos.',
      price_cents: 49999,
      stock: 5,
      image_url: 'https://cdn.example.com/nebula.png',
    }
    render(<ProductForm title="Editar producto" product={product} onSubmit={vi.fn()} onCancel={vi.fn()} />)
    expect(screen.getByLabelText('Categoría')).toHaveValue('consolas')
    expect(screen.getByLabelText('Nombre')).toHaveValue('PlayStation 5 Digital Edition')
    expect(screen.getByLabelText('Descripción')).toHaveValue('Consola PS5 sin lector de discos.')
    expect(screen.getByLabelText('Precio (€)')).toHaveValue('499,99')
    expect(screen.getByLabelText('Stock')).toHaveValue('5')
    expect(screen.getByLabelText('URL de la imagen')).toHaveValue('https://cdn.example.com/nebula.png')
  })

  test('REQ-FE-06: los details de un 400 del backend se muestran junto a su campo', async () => {
    const onSubmit = vi.fn().mockRejectedValue(
      new ApiError(400, 'Datos no válidos', [
        { field: 'price_cents', message: 'El precio es demasiado alto' },
        { field: 'name', message: 'Ya existe un producto con ese nombre' },
      ]),
    )
    render(<ProductForm title="Nuevo producto" onSubmit={onSubmit} onCancel={vi.fn()} />)
    await fillValid()
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(await screen.findByText('El precio es demasiado alto')).toBeInTheDocument()
    expect(screen.getByLabelText('Precio (€)')).toHaveAccessibleDescription('El precio es demasiado alto')
    expect(screen.getByLabelText('Nombre')).toHaveAccessibleDescription('Ya existe un producto con ese nombre')
  })

  test('REQ-FE-08: otro error del backend se muestra como alerta', async () => {
    const onSubmit = vi.fn().mockRejectedValue(new ApiError(403, 'No tienes permiso'))
    render(<ProductForm title="Nuevo producto" onSubmit={onSubmit} onCancel={vi.fn()} />)
    await fillValid()
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('No tienes permiso')
  })

  test('REQ-FE-08: el botón se desactiva mientras se guarda', async () => {
    let finish
    const onSubmit = vi.fn(() => new Promise((resolve) => (finish = resolve)))
    render(<ProductForm title="Nuevo producto" onSubmit={onSubmit} onCancel={vi.fn()} />)
    await fillValid()
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(screen.getByRole('button', { name: 'Guardando…' })).toBeDisabled()
    finish()
    expect(await screen.findByRole('button', { name: 'Guardar' })).toBeEnabled()
  })

  test('REQ-FE-07: "Cancelar" avisa sin enviar', async () => {
    const onSubmit = vi.fn()
    const onCancel = vi.fn()
    render(<ProductForm title="Nuevo producto" onSubmit={onSubmit} onCancel={onCancel} />)
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(onCancel).toHaveBeenCalled()
    expect(onSubmit).not.toHaveBeenCalled()
  })
})
