import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import Games from './Games.jsx'
import Login from './Login.jsx'
import Register from './Register.jsx'
import './App.css'

// Enrutado en el cliente con React Router: login, registro, dashboard (protegido) y 404.
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/" element={<Games />} />
        <Route
          path="*"
          element={
            <main className="auth">
              <h1>Página no encontrada</h1>
              <Link to="/">Volver al inicio</Link>
            </main>
          }
        />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
