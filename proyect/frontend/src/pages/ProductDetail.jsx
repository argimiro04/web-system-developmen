import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import * as productsApi from '../api/products.js'
import ErrorMessage from '../components/ErrorMessage.jsx'
import Loading from '../components/Loading.jsx'
import ProductImage from '../components/ProductImage.jsx'
import QuantitySelect, { MAX_PER_LINE } from '../components/QuantitySelect.jsx'
import { useCart } from '../context/CartContext.jsx'
import { useRequest } from '../hooks/useRequest.js'
import { findCategory } from '../utils/categories.js'
import { formatCents } from '../utils/money.js'
import NotFound from './NotFound.jsx'
import './ProductDetail.css'

// REQ-FE-11: detalle de un producto.
export default function ProductDetail() {
  const { id } = useParams()
  const { data: product, error, loading, run } = useRequest(productsApi.get)

  useEffect(() => {
    run(id)
  }, [id, run])

  if (error?.status === 404) {
    return <NotFound title="Producto no encontrado" text="Este producto no existe o ya no está a la venta." />
  }
  if (error) return <ErrorMessage error={error} />
  if (loading || !product) return <Loading />
  // key: si cambia el producto, la cantidad elegida vuelve a 1.
  return <ProductView key={product.id} product={product} />
}

function ProductView({ product }) {
  const [quantity, setQuantity] = useState(1)
  const [message, setMessage] = useState('')
  const { cartItems, addToCart } = useCart()
  const category = findCategory(product.category)
  const soldOut = product.stock === 0

  function handleAdd() {
    const inCart = cartItems.find((i) => i.productId === product.id)?.quantity ?? 0
    if (inCart >= Math.min(MAX_PER_LINE, product.stock)) {
      setMessage('Ya tienes en el carrito el máximo disponible de este producto')
      return
    }
    addToCart(product, quantity)
    setMessage('Añadido al carrito')
  }

  return (
    <article className="product-detail">
      <ProductImage product={product} className="product-detail__image" />
      <div className="product-detail__info">
        {category && (
          <p className="product-detail__category">
            <Link to={`/catalogo/${category.slug}`}>{category.name}</Link>
          </p>
        )}
        <h1>{product.name}</h1>
        {/* REQ-FE-05: la descripción se pinta como texto. */}
        <p className="product-detail__description">{product.description}</p>
        <p className="product-detail__price">{formatCents(product.price_cents)}</p>
        {soldOut ? (
          <p className="sold-out">Agotado</p>
        ) : (
          <>
            <p className="product-detail__stock">{product.stock} disponibles</p>
            <QuantitySelect id="quantity" value={quantity} stock={product.stock} onChange={setQuantity} />
          </>
        )}
        <button type="button" className="button button--primary" disabled={soldOut} onClick={handleAdd}>
          Añadir al carrito
        </button>
        {message && (
          <p className="product-detail__added" role="status">
            {message}
          </p>
        )}
      </div>
    </article>
  )
}
