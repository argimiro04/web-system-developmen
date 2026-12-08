import { safeImageUrl } from '../utils/images.js'

// Imágenes por defecto servidas desde public/img/categorias.
const DEFAULT_IMAGES = {
  videojuegos: '/img/categorias/videojuegos.svg',
  consolas: '/img/categorias/consolas.svg',
  'componentes-pc': '/img/categorias/componentes-pc.svg',
}

// 🔒 REQ-FE-05: solo se carga image_url si es https; si no, la imagen por defecto de la categoría.
export default function ProductImage({ product, className }) {
  const src = safeImageUrl(product.image_url) ?? DEFAULT_IMAGES[product.category] ?? DEFAULT_IMAGES.videojuegos
  return <img className={className} src={src} alt={product.name} loading="lazy" />
}
