import { ApiError } from '../api/client.js'

const GENERIC_ERROR = 'Ha ocurrido un error inesperado'

// REQ-FE-08: muestra el error.message del backend. Los errores que no vienen de la API
// pueden llevar detalles internos, así que se sustituyen por un mensaje genérico.
export default function ErrorMessage({ error }) {
  if (!error) return null
  const message = error instanceof ApiError ? error.message : GENERIC_ERROR
  return (
    <p className="error-message" role="alert">
      {message}
    </p>
  )
}
