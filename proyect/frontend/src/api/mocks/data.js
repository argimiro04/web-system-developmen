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

// Productos reales con precios orientativos en euros (no son ofertas ni precios oficiales).
// Sin image_url: se usa la imagen por defecto de cada categoría (REQ-FE-05).
const PRODUCTS = [
  product(1, 'videojuegos', 'The Legend of Zelda: Tears of the Kingdom', 'Aventura de mundo abierto por los cielos y las profundidades de Hyrule. Para Nintendo Switch.', 5999, 25),
  product(2, 'videojuegos', 'Mario Kart 8 Deluxe', 'Carreras con los personajes de Nintendo, 48 circuitos y hasta 4 jugadores en local. Para Nintendo Switch.', 4999, 40),
  product(3, 'videojuegos', 'God of War Ragnarök', 'Kratos y Atreus viajan por los nueve reinos de la mitología nórdica. Para PlayStation 5.', 6999, 0),
  product(4, 'videojuegos', 'Forza Horizon 5', 'Conducción en mundo abierto por los paisajes de México. Para Xbox Series X|S.', 3999, 60),
  product(5, 'consolas', 'PlayStation 5 Digital Edition', 'Consola PlayStation 5 sin lector de discos, con SSD de 1 TB y mando DualSense.', 49999, 5),
  product(6, 'consolas', 'Xbox Series X 1 TB', 'Consola Xbox con 4K a 120 FPS, lector de discos Blu-ray 4K y SSD de 1 TB.', 59999, 8),
  product(7, 'consolas', 'Nintendo Switch 2', 'Consola híbrida de Nintendo con pantalla de 7,9 pulgadas, para jugar en el televisor o en portátil.', 46999, 0),
  product(8, 'componentes-pc', 'NVIDIA GeForce RTX 4070 SUPER', 'Tarjeta gráfica con 12 GB GDDR6X, DLSS 3 y trazado de rayos para jugar en 1440p.', 62999, 4),
  product(9, 'componentes-pc', 'AMD Ryzen 7 7800X3D', 'Procesador de 8 núcleos y 16 hilos con 3D V-Cache, socket AM5.', 39999, 10),
  product(10, 'componentes-pc', 'Corsair Vengeance DDR5 32 GB', 'Kit de memoria 2x16 GB DDR5 a 6000 MHz.', 10999, 15),
  product(11, 'componentes-pc', 'Samsung 990 PRO 2 TB', 'SSD NVMe PCIe 4.0 con lecturas de hasta 7450 MB/s.', 17999, 12),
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
    items: [{ product_id: 1, name: 'The Legend of Zelda: Tears of the Kingdom', quantity: 1, unit_price_cents: 5999 }],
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
