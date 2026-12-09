import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './App.css'

// Punto de entrada. Aquí irán el router y las rutas (/login, /register, / y 404).
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <h1>GameList</h1>
  </StrictMode>,
)
