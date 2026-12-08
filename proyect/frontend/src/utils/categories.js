// Pestañas del catálogo (spec 05, tabla de vistas). Son fijas, así que la app sabe sin
// esperar a la API si una URL /catalogo/:categoria existe o es una 404.

export const CATEGORIES = [
  { slug: 'videojuegos', name: 'Videojuegos' },
  { slug: 'consolas', name: 'Consolas' },
  { slug: 'componentes-pc', name: 'Componentes de PC' },
]

export const DEFAULT_CATEGORY = 'videojuegos'

export function findCategory(slug) {
  return CATEGORIES.find((category) => category.slug === slug) ?? null
}
