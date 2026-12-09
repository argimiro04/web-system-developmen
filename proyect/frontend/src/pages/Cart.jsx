import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import * as ordersApi from '../api/orders.js'
import * as productsApi from '../api/products.js'
import ErrorMessage from '../components/ErrorMessage.jsx'
import Loading from '../components/Loading.jsx'
import QuantitySelect from '../components/QuantitySelect.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useCart } from '../context/CartContext.jsx'
import { useRequest } from '../hooks/useRequest.js'
import { formatCents } from '../utils/money.js'
import './Cart.css'

// REQ-FE-12: el carrito. 🔒 Precio, nombre y stock se piden a la API (nunca se usa nada guardado).
// REQ-FE-13: pago simulado. 🔒 No hay ningún campo de datos de pago y solo se envían ids y cantidades.
export default function Cart() {
  const { cartItems, updateQuantity, removeFromCart, clearCart } = useCart()
  const { user, loading: authLoading } = useAuth()
  const navigate = useNavigate()
  const [notice, setNotice] = useState('')
  const [paying, setPaying] = useState(false)
  const [payError, setPayError] = useState(null)

  // Pide cada producto; los que ya no existen (404) se quitan y los que tienen menos stock se ajustan.
  const fetchProducts = useCallback(
    async (lines) => {
      const results = await Promise.allSettled(lines.map((line) => productsApi.get(line.productId)))
      const byId = new Map()
      let removed = 0
      for (const [index, result] of results.entries()) {
        const line = lines[index]
        if (result.status === 'fulfilled') {
          const product = result.value
          byId.set(product.id, product)
          if (product.stock > 0 && line.quantity > product.stock) updateQuantity(line.productId, product.stock)
        } else if (result.reason?.status === 404) {
          removeFromCart(line.productId)
          removed += 1
        } else {
          throw result.reason
        }
      }
      if (removed) setNotice('Algunos productos ya no están disponibles y se han quitado del carrito.')
      return byId
    },
    [removeFromCart, updateQuantity],
  )

  const { data: products, error, run } = useRequest(fetchProducts)
  // Los productos se piden al entrar; en esta página el carrito solo puede cambiar de cantidad o perder líneas.
  const [initialLines] = useState(cartItems)
  useEffect(() => {
    if (initialLines.length) run(initialLines)
  }, [initialLines, run])

  if (cartItems.length === 0) {
    return (
      <section className="cart">
        <h1>Carrito</h1>
        {notice && <p className="notice">{notice}</p>}
        <p>Tu carrito está vacío</p>
        <Link to="/">Volver al inicio</Link>
      </section>
    )
  }

  if (error) {
    return (
      <section className="cart">
        <h1>Carrito</h1>
        <ErrorMessage error={error} />
      </section>
    )
  }

  if (!products) {
    return (
      <section className="cart">
        <h1>Carrito</h1>
        <Loading />
      </section>
    )
  }

  const lines = cartItems
    .filter((item) => products.has(item.productId))
    .map((item) => ({ ...item, product: products.get(item.productId) }))
  const total = lines.reduce((sum, line) => sum + line.product.price_cents * line.quantity, 0)
  const hasSoldOut = lines.some((line) => line.product.stock === 0)

  async function handlePay() {
    // Sin sesión se va al login, que después devuelve aquí con el carrito intacto.
    if (!user) {
      navigate('/login', { state: { from: '/carrito' } })
      return
    }
    setPaying(true)
    setPayError(null)
    try {
      const order = await ordersApi.create(cartItems)
      clearCart()
      navigate('/pedidos', { state: { orderId: order.id } })
    } catch (err) {
      setPayError(err)
      setPaying(false)
      // 409: el stock ha cambiado; se vuelve a pedir para mostrar las cantidades disponibles.
      if (err?.status === 409) run(cartItems)
    }
  }

  return (
    <section className="cart">
      <h1>Carrito</h1>
      {notice && <p className="notice">{notice}</p>}
      <ul className="cart__lines">
        {lines.map(({ productId, quantity, product }) => (
          <li key={productId} className="cart-line">
            <h2 className="cart-line__name">
              <Link to={`/productos/${productId}`}>{product.name}</Link>
            </h2>
            <p className="cart-line__price">Precio: {formatCents(product.price_cents)}</p>
            {product.stock === 0 ? (
              <p className="sold-out">Agotado</p>
            ) : (
              <QuantitySelect
                id={`quantity-${productId}`}
                label={`Cantidad de ${product.name}`}
                value={quantity}
                stock={product.stock}
                onChange={(value) => updateQuantity(productId, value)}
              />
            )}
            <p className="cart-line__subtotal">Subtotal: {formatCents(product.price_cents * quantity)}</p>
            <button type="button" className="button" onClick={() => removeFromCart(productId)}>
              Quitar <span className="visually-hidden">{product.name}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="cart__total">
        Total: <strong data-testid="cart-total">{formatCents(total)}</strong>
      </p>
      {hasSoldOut && <p className="cart__warning">Quita los productos agotados para poder pagar</p>}
      <ErrorMessage error={payError} />
      <button
        type="button"
        className="button button--primary"
        onClick={handlePay}
        disabled={paying || authLoading || hasSoldOut}
      >
        {paying ? 'Pagando…' : 'Pagar (simulado)'}
      </button>
      <p className="cart__note">Es una tienda de prueba: no se cobra nada ni se piden datos de pago.</p>
    </section>
  )
}
