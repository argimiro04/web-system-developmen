import { useEffect } from 'react'
import { useParams } from 'react-router-dom'
import * as productsApi from '../api/products.js'
import ErrorMessage from '../components/ErrorMessage.jsx'
import Loading from '../components/Loading.jsx'
import ProductCard from '../components/ProductCard.jsx'
import { useCart } from '../context/CartContext.jsx'
import { useRequest } from '../hooks/useRequest.js'
import { DEFAULT_CATEGORY, findCategory } from '../utils/categories.js'
import NotFound from './NotFound.jsx'

// REQ-FE-10: productos de una pestaña. En `/` se muestra la pestaña por defecto.
export default function Catalog() {
  const { categoria = DEFAULT_CATEGORY } = useParams()
  const category = findCategory(categoria)
  const { data: products, error, loading, run } = useRequest(productsApi.list)

  useEffect(() => {
    if (category) run(category.slug)
  }, [category, run])

  if (!category) return <NotFound />

  return (
    <section className="catalog">
      <h1>{category.name}</h1>
      <CatalogBody products={products} error={error} loading={loading} />
    </section>
  )
}

function CatalogBody({ products, error, loading }) {
  const { addToCart } = useCart()
  if (error) return <ErrorMessage error={error} />
  if (loading || !products) return <Loading />
  if (products.length === 0) return <p>No hay productos en esta sección</p>
  return (
    <div className="product-grid">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} onAdd={(p) => addToCart(p)} />
      ))}
    </div>
  )
}
