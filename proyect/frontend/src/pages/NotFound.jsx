import { Link } from 'react-router-dom'

// REQ-FE-02: página 404 con enlace al catálogo.
export default function NotFound({ title = 'Página no encontrada', text = 'La página que buscas no existe.' }) {
  return (
    <section className="not-found">
      <h1>{title}</h1>
      <p>{text}</p>
      <Link to="/">Volver al catálogo</Link>
    </section>
  )
}
