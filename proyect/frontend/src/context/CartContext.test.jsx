import { act, renderHook } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { CartProvider, useCart } from './CartContext.jsx'

const zelda = { id: 1, name: 'The Legend of Zelda: Tears of the Kingdom', price_cents: 5999, stock: 25 }
const rtx = { id: 8, name: 'NVIDIA GeForce RTX 4070 SUPER', price_cents: 62999, stock: 4 }

const stored = () => JSON.parse(localStorage.getItem('cart'))

function renderCart() {
  return renderHook(() => useCart(), { wrapper: CartProvider })
}

describe('REQ-FE-12: carrito en el navegador', () => {
  test('REQ-FE-12: empieza vacío', () => {
    const { result } = renderCart()
    expect(result.current.items).toEqual([])
    expect(result.current.count).toBe(0)
  })

  test('REQ-FE-12: se guarda en localStorage (clave cart) solo con ids y cantidades', () => {
    const { result } = renderCart()
    act(() => result.current.add(zelda, 2))
    expect(stored()).toEqual([{ productId: 1, quantity: 2 }])
    expect(localStorage.getItem('cart')).not.toMatch(/price|name/)
  })

  test('REQ-FE-12: sobrevive a recargar (se lee al montar)', () => {
    localStorage.setItem('cart', JSON.stringify([{ productId: 5, quantity: 1 }, { productId: 1, quantity: 3 }]))
    const { result } = renderCart()
    expect(result.current.items).toEqual([
      { productId: 5, quantity: 1 },
      { productId: 1, quantity: 3 },
    ])
    expect(result.current.count).toBe(4)
  })

  test('REQ-FE-12: añadir un producto repetido suma la cantidad', () => {
    const { result } = renderCart()
    act(() => result.current.add(zelda))
    act(() => result.current.add(zelda, 2))
    expect(result.current.items).toEqual([{ productId: 1, quantity: 3 }])
  })

  test('REQ-FE-12: la cantidad por línea no pasa de 10', () => {
    const { result } = renderCart()
    let added
    act(() => {
      added = result.current.add(zelda, 8)
    })
    expect(added).toBe(8)
    act(() => {
      added = result.current.add(zelda, 5)
    })
    expect(added).toBe(2)
    expect(result.current.items).toEqual([{ productId: 1, quantity: 10 }])
  })

  test('REQ-FE-12: la cantidad nunca supera el stock conocido', () => {
    const { result } = renderCart()
    act(() => result.current.add(rtx, 3))
    let added
    act(() => {
      added = result.current.add(rtx, 3)
    })
    expect(added).toBe(1)
    expect(result.current.items).toEqual([{ productId: 8, quantity: 4 }])
  })

  test('REQ-FE-12: dos añadidos seguidos (antes de volver a pintar) no superan el stock', () => {
    const { result } = renderCart()
    act(() => {
      result.current.add(rtx, 3)
      result.current.add(rtx, 3)
    })
    expect(result.current.items).toEqual([{ productId: 8, quantity: 4 }])
  })

  test('REQ-FE-12: dos añadidos seguidos no superan 10 unidades por línea', () => {
    const { result } = renderCart()
    act(() => {
      result.current.add(zelda, 6)
      result.current.add(zelda, 6)
    })
    expect(result.current.items).toEqual([{ productId: 1, quantity: 10 }])
  })

  test('REQ-FE-12: poner la cantidad a 0 quita la línea (como updateQuantity del módulo 04)', () => {
    const { result } = renderCart()
    act(() => result.current.add(zelda, 2))
    act(() => result.current.setQuantity(1, 0))
    expect(result.current.items).toEqual([])
  })

  test('REQ-FE-12: un producto agotado no se añade', () => {
    const { result } = renderCart()
    let added
    act(() => {
      added = result.current.add({ ...zelda, stock: 0 })
    })
    expect(added).toBe(0)
    expect(result.current.items).toEqual([])
  })

  test('REQ-FE-12: se puede cambiar la cantidad (entre 1 y 10) y quitar líneas', () => {
    const { result } = renderCart()
    act(() => result.current.add(zelda))
    act(() => result.current.add(rtx))
    act(() => result.current.setQuantity(1, 4))
    expect(result.current.items).toContainEqual({ productId: 1, quantity: 4 })
    act(() => result.current.setQuantity(1, 99))
    expect(result.current.items).toContainEqual({ productId: 1, quantity: 10 })

    act(() => result.current.remove(8))
    expect(result.current.items).toEqual([{ productId: 1, quantity: 10 }])
    expect(stored()).toEqual([{ productId: 1, quantity: 10 }])
  })

  test('REQ-FE-12: vaciar el carrito', () => {
    const { result } = renderCart()
    act(() => result.current.add(zelda))
    act(() => result.current.clear())
    expect(result.current.items).toEqual([])
    expect(stored()).toEqual([])
  })

  test.each([
    ['texto que no es JSON', 'no-es-json'],
    ['un objeto', JSON.stringify({ productId: 1, quantity: 1 })],
  ])('REQ-FE-12: un carrito guardado inválido (%s) se descarta', (_label, value) => {
    localStorage.setItem('cart', value)
    const { result } = renderCart()
    expect(result.current.items).toEqual([])
  })

  test('REQ-FE-12: 🔒 de lo guardado solo se aceptan ids y cantidades válidos', () => {
    localStorage.setItem(
      'cart',
      JSON.stringify([
        { productId: 1, quantity: 2, price_cents: 1 },
        { productId: 'x', quantity: 1 },
        { productId: 5, quantity: -3 },
        { productId: 8, quantity: 50 },
        { productId: 1, quantity: 1 },
      ]),
    )
    const { result } = renderCart()
    expect(result.current.items).toEqual([
      { productId: 1, quantity: 3 },
      { productId: 8, quantity: 10 },
    ])
  })
})
