// REQ-FE-09: datos simulados para trabajar sin backend (VITE_USE_MOCKS=true).
//
// Usuarios de prueba (solo existen en estos mocks, en la memoria del navegador):
//   admin    → admin@tienda.test   / Admin1234
//   customer → cliente@tienda.test / Cliente1234
// 🔒 No son credenciales reales ni las del seed del backend (esas van en backend/.env).

export const MOCK_USERS = {
  admin: { email: 'admin@tienda.test', password: 'Admin1234' },
  customer: { email: 'cliente@tienda.test', password: 'Cliente1234' },
}

const CATEGORIES = [
  { slug: 'videojuegos', name: 'Videojuegos' },
  { slug: 'consolas', name: 'Consolas' },
  { slug: 'componentes-pc', name: 'Componentes de PC' },
]

const T0 = '2026-11-01T10:00:00.000Z'

function product(id, category, name, description, price_cents, stock) {
  return { id, category, name, description, price_cents, stock, image_url: null, created_at: T0, updated_at: T0 }
}

const PRODUCTS = [
  product(1, 'videojuegos', 'Leyendas del Abismo', 'Aventura de acción en un mundo abierto submarino.', 5999, 25),
  product(2, 'videojuegos', 'Turbo Karts Arena', 'Carreras arcade para hasta 4 jugadores en local.', 3999, 40),
  product(3, 'videojuegos', 'Crónicas de Hierro', 'Estrategia por turnos con campaña de 40 horas.', 4499, 0),
  product(4, 'videojuegos', 'Pixel Farm Story', 'Simulador de granja relajante con estilo pixel art.', 1999, 60),
  product(5, 'consolas', 'Nébula X', 'Consola de sobremesa 4K con 1 TB de almacenamiento.', 49999, 5),
  product(6, 'consolas', 'Nébula X Portátil', 'Versión portátil con pantalla OLED de 7 pulgadas.', 32999, 8),
  product(7, 'consolas', 'RetroBox Mini', 'Consola retro con 50 juegos clásicos preinstalados.', 7999, 0),
  product(8, 'componentes-pc', 'Gráfica Vórtice 4070', 'Tarjeta gráfica de 12 GB GDDR6X para jugar en 1440p.', 62999, 4),
  product(9, 'componentes-pc', 'Procesador Kron 7 8700', 'CPU de 8 núcleos y 16 hilos, hasta 5,2 GHz.', 31999, 10),
  product(10, 'componentes-pc', 'Memoria Rayo DDR5 32 GB', 'Kit 2x16 GB a 6000 MHz.', 10999, 15),
  product(11, 'componentes-pc', 'SSD Cometa 2 TB NVMe', 'Lecturas de hasta 7000 MB/s.', 13999, 12),
]

const USERS = [
  { id: 1, name: 'Admin Tienda', email: MOCK_USERS.admin.email, password: MOCK_USERS.admin.password, role: 'admin' },
  { id: 2, name: 'Cliente Demo', email: MOCK_USERS.customer.email, password: MOCK_USERS.customer.password, role: 'customer' },
]

const ORDERS = [
  {
    id: 1,
    user_id: 2,
    status: 'paid',
    created_at: '2026-11-15T18:30:00.000Z',
    items: [{ product_id: 1, name: 'Leyendas del Abismo', quantity: 1, unit_price_cents: 5999 }],
  },
]

/** Estado en memoria; se reinicia al recargar la página o con resetMockDb(). */
export const db = {}

export function resetMockDb() {
  db.categories = structuredClone(CATEGORIES)
  db.products = structuredClone(PRODUCTS)
  db.users = structuredClone(USERS)
  db.orders = structuredClone(ORDERS)
  db.nextId = { products: 100, users: 100, orders: 100 }
}

resetMockDb()
