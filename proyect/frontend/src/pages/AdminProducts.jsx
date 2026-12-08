import { useEffect, useState } from 'react'
import * as productsApi from '../api/products.js'
import ErrorMessage from '../components/ErrorMessage.jsx'
import Loading from '../components/Loading.jsx'
import ProductForm from '../components/ProductForm.jsx'
import { useRequest } from '../hooks/useRequest.js'
import { CATEGORIES, findCategory } from '../utils/categories.js'
import { formatCents } from '../utils/money.js'
import './AdminProducts.css'

const NEW = 'new'

// REQ-FE-07: CRUD de productos para el admin. La ruta ya está protegida por AdminRoute
// y el backend comprueba el rol de todos modos (403).
export default function AdminProducts() {
  const [filter, setFilter] = useState('')
  const [editing, setEditing] = useState(null) // null, NEW o el producto que se edita
  const [notice, setNotice] = useState('')
  const [actionError, setActionError] = useState(null)
  const { data: products, error, loading, run, setData } = useRequest(productsApi.list)

  useEffect(() => {
    run(filter || undefined)
  }, [filter, run])

  const inFilter = (product) => !filter || product.category === filter

  function startEditing(target) {
    setNotice('')
    setActionError(null)
    setEditing(target)
  }

  // Si falla, ProductForm muestra el error; aquí solo se actualiza la lista sin recargar.
  async function handleSave(payload) {
    if (editing === NEW) {
      const created = await productsApi.create(payload)
      setData((list) => (inFilter(created) ? [...list, created] : list))
      setNotice('Producto creado')
    } else {
      const updated = await productsApi.update(editing.id, payload)
      setData((list) =>
        list.flatMap((p) => (p.id !== updated.id ? [p] : inFilter(updated) ? [updated] : [])),
      )
      setNotice('Producto actualizado')
    }
    setEditing(null)
  }

  async function handleDelete(product) {
    setNotice('')
    setActionError(null)
    if (!window.confirm(`¿Seguro que quieres borrar "${product.name}"? No se puede deshacer.`)) return
    try {
      await productsApi.remove(product.id)
      setData((list) => list.filter((p) => p.id !== product.id))
      if (editing?.id === product.id) setEditing(null)
      setNotice('Producto borrado')
    } catch (err) {
      setActionError(err) // por ejemplo, 409 si el producto tiene ventas
    }
  }

  return (
    <section className="admin">
      <h1>Panel de productos</h1>

      <div className="admin__toolbar">
        <label htmlFor="admin-filter">Filtrar por categoría</label>
        <select id="admin-filter" value={filter} onChange={(event) => setFilter(event.target.value)}>
          <option value="">Todas</option>
          {CATEGORIES.map(({ slug, name }) => (
            <option key={slug} value={slug}>
              {name}
            </option>
          ))}
        </select>
        <button type="button" className="button button--primary" onClick={() => startEditing(NEW)}>
          Nuevo producto
        </button>
      </div>

      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}
      <ErrorMessage error={actionError} />

      {editing && (
        <ProductForm
          key={editing === NEW ? NEW : editing.id}
          title={editing === NEW ? 'Nuevo producto' : 'Editar producto'}
          product={editing === NEW ? undefined : editing}
          onSubmit={handleSave}
          onCancel={() => setEditing(null)}
        />
      )}

      {error ? (
        <ErrorMessage error={error} />
      ) : loading || !products ? (
        <Loading />
      ) : (
        <ProductTable products={products} onEdit={startEditing} onDelete={handleDelete} />
      )}
    </section>
  )
}

function ProductTable({ products, onEdit, onDelete }) {
  if (products.length === 0) return <p>No hay productos en esta sección</p>
  // La caja admin__table-wrap permite desplazar la tabla en horizontal en pantallas estrechas.
  return (
    <div className="admin__table-wrap">
      <table className="admin__table">
        <thead>
          <tr>
            <th scope="col">Nombre</th>
            <th scope="col">Categoría</th>
            <th scope="col">Precio</th>
            <th scope="col">Stock</th>
            <th scope="col">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <tr key={product.id}>
              <td>{product.name}</td>
              <td>{findCategory(product.category)?.name ?? product.category}</td>
              <td>{formatCents(product.price_cents)}</td>
              <td>{product.stock}</td>
              <td>
                <div className="admin__actions">
                  <button
                    type="button"
                    className="button"
                    aria-label={`Editar ${product.name}`}
                    onClick={() => onEdit(product)}
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    className="button button--danger"
                    aria-label={`Borrar ${product.name}`}
                    onClick={() => onDelete(product)}
                  >
                    Borrar
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
