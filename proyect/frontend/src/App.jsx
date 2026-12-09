import { Route, Routes } from 'react-router-dom'
import AdminRoute from './components/AdminRoute.jsx'
import Navbar from './components/Navbar.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import AdminProducts from './pages/AdminProducts.jsx'
import Cart from './pages/Cart.jsx'
import Catalog from './pages/Catalog.jsx'
import Home from './pages/Home.jsx'
import Login from './pages/Login.jsx'
import NotFound from './pages/NotFound.jsx'
import Orders from './pages/Orders.jsx'
import ProductDetail from './pages/ProductDetail.jsx'
import Register from './pages/Register.jsx'

// REQ-FE-02: tabla de rutas de la spec 05. El router y los providers están en main.jsx.
export default function App() {
  return (
    <>
      {/* REQ-FE-16: con el teclado, el primer Tab permite saltarse la navegación e ir al contenido. */}
      <a href="#contenido" className="skip-link">
        Saltar al contenido
      </a>
      <Navbar />
      {/* tabIndex -1: el enlace de salto puede mover el foco aquí, sin añadir main al orden del Tab. */}
      <main id="contenido" className="page" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/catalogo/:categoria" element={<Catalog />} />
          <Route path="/productos/:id" element={<ProductDetail />} />
          <Route path="/carrito" element={<Cart />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/pedidos" element={<Orders />} />
          </Route>
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<AdminProducts />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </>
  )
}
