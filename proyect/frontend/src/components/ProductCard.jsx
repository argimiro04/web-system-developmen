import { Link } from 'react-router-dom'
import { formatCents } from '../utils/money.js'
import ProductImage from './ProductImage.jsx'
import './ProductCard.css'

// REQ-FE-10: tarjeta del catálogo. `onAdd` lo conecta el carrito (REQ-FE-12).
export default function ProductCard({ product, onAdd }) {
  const soldOut = product.stock === 0
  return (
    <article className="product-card">
      <ProductImage product={product} className="product-card__image" />
      <h2 className="product-card__name">
        <Link to={`/productos/${product.id}`}>{product.name}</Link>
      </h2>
      <p className="product-card__price">{formatCents(product.price_cents)}</p>
      {soldOut && <p className="sold-out">Agotado</p>}
      <button type="button" className="button button--primary" disabled={soldOut} onClick={() => onAdd?.(product)}>
        Añadir al carrito
      </button>
    </article>
  )
}
