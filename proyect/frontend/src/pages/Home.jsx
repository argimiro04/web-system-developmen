import { Link } from 'react-router-dom'
import { CATEGORIES } from '../utils/categories.js'
import './Home.css'

// Texto corto de cada sección (las secciones salen de utils/categories.js).
const DESCRIPTIONS = {
  videojuegos: 'Los últimos lanzamientos para Nintendo, PlayStation y Xbox.',
  consolas: 'PlayStation 5, Xbox Series X y Nintendo Switch 2.',
  'componentes-pc': 'Gráficas, procesadores, memoria y almacenamiento.',
}

// REQ-FE-02: página de inicio. Solo da la bienvenida y enlaza a cada sección del catálogo.
export default function Home() {
  return (
    <section className="home">
      <h1>Bienvenido a Tienda Gamer</h1>
      <p className="home__intro">Elige una sección para empezar a comprar.</p>
      <ul className="home__sections">
        {CATEGORIES.map(({ slug, name }) => (
          <li key={slug}>
            <Link to={`/catalogo/${slug}`} className="home__section">
              <span className="home__section-name">{name}</span>
              <span className="home__section-text">{DESCRIPTIONS[slug]}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
