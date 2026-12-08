import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import * as ordersApi from '../api/orders.js'
import ErrorMessage from '../components/ErrorMessage.jsx'
import Loading from '../components/Loading.jsx'
import { useRequest } from '../hooks/useRequest.js'
import { formatCents, formatDate } from '../utils/money.js'
import './Orders.css'

const STATUS_LABELS = { paid: 'Pagado' }

// REQ-FE-13: pedidos del usuario (el backend ya los da del más reciente al más antiguo).
export default function Orders() {
  const location = useLocation()
  const newOrderId = location.state?.orderId
  const { data: orders, error, loading, run } = useRequest(ordersApi.list)

  useEffect(() => {
    run()
  }, [run])

  return (
    <section className="orders">
      <h1>Mis pedidos</h1>
      {Number.isInteger(newOrderId) && (
        <p className="notice" role="status">
          ¡Gracias! Tu pedido #{newOrderId} se ha realizado correctamente.
        </p>
      )}
      <OrderList orders={orders} error={error} loading={loading} />
    </section>
  )
}

function OrderList({ orders, error, loading }) {
  if (error) return <ErrorMessage error={error} />
  if (loading || !orders) return <Loading />
  if (orders.length === 0) return <p>Todavía no has hecho ningún pedido</p>
  return orders.map((order) => (
    <article key={order.id} className="order">
      <h2>Pedido #{order.id}</h2>
      <p className="order__meta">
        <time dateTime={order.created_at}>{formatDate(order.created_at)}</time>
        {' · '}
        <span>{STATUS_LABELS[order.status] ?? order.status}</span>
      </p>
      <ul className="order__items">
        {order.items.map((item) => (
          <li key={item.product_id}>
            <span>{`${item.quantity} × ${item.name}`}</span>{' '}
            <span>{formatCents(item.quantity * item.unit_price_cents)}</span>
          </li>
        ))}
      </ul>
      <p className="order__total">
        Total: <strong data-testid="order-total">{formatCents(order.total_cents)}</strong>
      </p>
    </article>
  ))
}
