// REQ-FE-12: estado global del carrito con la Context API (módulo 04, "Managing State With The Context API").
//
// Mismo patrón que el ejercicio 04: createContext + un Provider que guarda el estado con useState
// + useContext en los componentes. Así Navbar, Catalog, ProductDetail y Cart leen el carrito
// sin pasarlo por props (sin prop drilling). Los nombres también son los del módulo 04:
// cartItems, addToCart, removeFromCart, updateQuantity y clearCart.
//
// Diferencias con el ejercicio 04 (las pide la spec 05 del proyecto):
//   1. El carrito se guarda en localStorage (clave `cart`) para que sobreviva a recargar la página.
//      Como no depende de la sesión, también sobrevive a cerrar sesión.
//   2. 🔒 Cada línea guarda SOLO { productId, quantity }, no el nombre ni el precio. Lo guardado en
//      el navegador lo puede editar cualquiera; por eso Cart.jsx pide precio y nombre a la API.
//   3. Ninguna línea pasa de 10 unidades (MAX_PER_LINE) ni del stock del producto.

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { MAX_PER_LINE } from '../components/QuantitySelect.jsx'

const STORAGE_KEY = 'cart'

// Sin valor por defecto (null): si un componente usa el carrito fuera del Provider,
// useCart() lanza un error claro en vez de devolver funciones que no hacen nada.
const CartContext = createContext(null)

// Deja una cantidad entre 1 y 10.
const clamp = (quantity) => Math.min(Math.max(quantity, 1), MAX_PER_LINE)

/**
 * Lee el carrito guardado en localStorage al arrancar.
 * Lo guardado puede estar roto o manipulado, así que solo se acepta lo que tenga sentido:
 *   - si no es JSON o no es un array → carrito vacío;
 *   - de cada línea se coge solo productId y quantity (cualquier price o name se ignora);
 *   - se descartan ids o cantidades que no sean enteros positivos;
 *   - si un producto aparece dos veces, se juntan sus cantidades (máximo 10).
 */
function loadCart() {
  let raw
  try {
    raw = JSON.parse(localStorage.getItem(STORAGE_KEY))
  } catch {
    return []
  }
  if (!Array.isArray(raw)) return []
  const merged = new Map() // productId → cantidad
  for (const entry of raw) {
    const { productId, quantity } = entry ?? {}
    if (!Number.isInteger(productId) || productId <= 0 || !Number.isInteger(quantity) || quantity < 1) continue
    merged.set(productId, clamp((merged.get(productId) ?? 0) + quantity))
  }
  return [...merged].map(([productId, quantity]) => ({ productId, quantity }))
}

export function CartProvider({ children }) {
  // Estado del carrito: [{ productId, quantity }, ...].
  // useState(loadCart) recibe la FUNCIÓN (sin paréntesis): React solo la ejecuta en el primer
  // render, así no se lee localStorage cada vez que el componente se vuelve a pintar.
  const [cartItems, setCartItems] = useState(loadCart)

  // Cada vez que cambia el carrito, se guarda en localStorage (por eso sobrevive a recargar).
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cartItems))
  }, [cartItems])

  // Todas las funciones siguen la regla del módulo 04 "Never Mutate State Directly":
  // nada de push, splice ni item.quantity++; siempre un array nuevo (map, filter, spread).
  //
  // Además usan la forma "funcional" de setState: setCartItems((list) => ...).
  // React le pasa a esa función la lista MÁS RECIENTE. Si en vez de eso usáramos la variable
  // cartItems directamente (como en el ejercicio 04), dos llamadas seguidas antes de volver a
  // pintar verían la misma lista antigua y la segunda podría saltarse los límites de stock o de 10.
  //
  // useCallback hace que cada función sea siempre la misma entre renders. No es imprescindible
  // en una app de este tamaño, pero evita que Cart.jsx vuelva a pedir los productos sin motivo,
  // porque su función de carga depende de removeFromCart y updateQuantity.

  /** Añade `quantity` unidades de un producto sin pasar de 10 por línea ni del stock. */
  const addToCart = useCallback((product, quantity = 1) => {
    setCartItems((list) => {
      const current = list.find((item) => item.productId === product.id)?.quantity ?? 0
      const next = Math.min(current + quantity, MAX_PER_LINE, product.stock)
      // Si ya estaba al máximo (o el producto está agotado), el carrito se queda igual.
      if (next <= current) return list
      return current
        ? // Ya estaba: misma lista, con una copia de esa línea con la nueva cantidad.
          list.map((item) => (item.productId === product.id ? { ...item, quantity: next } : item))
        : // No estaba: lista nueva con la línea añadida al final.
          [...list, { productId: product.id, quantity: next }]
    })
  }, [])

  /** Cambia la cantidad de una línea. Con 0 o menos la línea desaparece (como en el módulo 04). */
  const updateQuantity = useCallback((productId, quantity) => {
    setCartItems((list) =>
      quantity <= 0
        ? list.filter((item) => item.productId !== productId)
        : list.map((item) => (item.productId === productId ? { ...item, quantity: clamp(quantity) } : item)),
    )
  }, [])

  /** Quita una línea entera. */
  const removeFromCart = useCallback((productId) => {
    setCartItems((list) => list.filter((item) => item.productId !== productId))
  }, [])

  /** Vacía el carrito (se usa tras pagar el pedido). */
  const clearCart = useCallback(() => setCartItems([]), [])

  // Lo que el Provider "reparte" a todos los componentes que estén dentro.
  // cartCount no es otro estado: se calcula a partir de cartItems (unidades, no líneas:
  // 2 Zelda + 1 PS5 = 3). useMemo evita crear un objeto nuevo en cada render si nada ha cambiado.
  const value = useMemo(
    () => ({
      cartItems,
      cartCount: cartItems.reduce((sum, item) => sum + item.quantity, 0),
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
    }),
    [cartItems, addToCart, removeFromCart, updateQuantity, clearCart],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

/**
 * Hook para usar el carrito: `const { cartItems, addToCart } = useCart()`.
 * Por dentro es el useContext(CartContext) del módulo 04, con una comprobación añadida.
 */
// eslint-disable-next-line react-refresh/only-export-components -- el hook va junto a su contexto
export function useCart() {
  const context = useContext(CartContext)
  if (!context) throw new Error('useCart debe usarse dentro de <CartProvider>')
  return context
}
