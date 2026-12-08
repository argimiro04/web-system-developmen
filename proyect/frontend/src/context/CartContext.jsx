// REQ-FE-12: carrito en localStorage (clave `cart`) como [{ productId, quantity }].
// 🔒 Solo ids y cantidades: precios y nombres se piden siempre a la API para pintarlo.
// Es independiente de la sesión, así que sobrevive a cerrar sesión.

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { MAX_PER_LINE } from '../components/QuantitySelect.jsx'

const STORAGE_KEY = 'cart'
const CartContext = createContext(null)

const clamp = (quantity) => Math.min(Math.max(quantity, 1), MAX_PER_LINE)

/** Lee el carrito guardado y descarta todo lo que no sea { productId, quantity } válido. */
function loadCart() {
  let raw
  try {
    raw = JSON.parse(localStorage.getItem(STORAGE_KEY))
  } catch {
    return []
  }
  if (!Array.isArray(raw)) return []
  const merged = new Map()
  for (const entry of raw) {
    const { productId, quantity } = entry ?? {}
    if (!Number.isInteger(productId) || productId <= 0 || !Number.isInteger(quantity) || quantity < 1) continue
    merged.set(productId, clamp((merged.get(productId) ?? 0) + quantity))
  }
  return [...merged].map(([productId, quantity]) => ({ productId, quantity }))
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(loadCart)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  }, [items])

  /** Añade `quantity` unidades sin pasar de 10 por línea ni del stock del producto. */
  const add = useCallback((product, quantity = 1) => {
    setItems((list) => {
      const current = list.find((i) => i.productId === product.id)?.quantity ?? 0
      const next = Math.min(current + quantity, MAX_PER_LINE, product.stock)
      if (next <= current) return list
      return current
        ? list.map((i) => (i.productId === product.id ? { ...i, quantity: next } : i))
        : [...list, { productId: product.id, quantity: next }]
    })
  }, [])

  const setQuantity = useCallback((productId, quantity) => {
    setItems((list) =>
      quantity <= 0
        ? list.filter((i) => i.productId !== productId)
        : list.map((i) => (i.productId === productId ? { ...i, quantity: clamp(quantity) } : i)),
    )
  }, [])

  const remove = useCallback((productId) => {
    setItems((list) => list.filter((i) => i.productId !== productId))
  }, [])

  const clear = useCallback(() => setItems([]), [])

  const value = useMemo(
    () => ({
      items,
      count: items.reduce((sum, i) => sum + i.quantity, 0),
      add,
      setQuantity,
      remove,
      clear,
    }),
    [items, add, setQuantity, remove, clear],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components -- el hook va junto a su contexto
export function useCart() {
  const context = useContext(CartContext)
  if (!context) throw new Error('useCart debe usarse dentro de <CartProvider>')
  return context
}
