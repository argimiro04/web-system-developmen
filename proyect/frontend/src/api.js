// Única puerta de entrada a la API: ningún otro archivo hace fetch ni toca el token.
const API = import.meta.env.VITE_API_URL

// El token se guarda en localStorage para que la sesión sobreviva a recargar la página.
export const getToken = () => localStorage.getItem('token')
export const saveToken = (token) => localStorage.setItem('token', token)
export const removeToken = () => localStorage.removeItem('token')

// Hace la petición y devuelve el JSON de la respuesta.
// Si la API responde con error, lanza un Error con el mensaje que manda el backend ({ "error": "..." }).
export async function api(path, { method = 'GET', body } = {}) {
  const token = getToken()
  let res
  try {
    res = await fetch(API + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        // Solo se manda la cabecera si hay sesión.
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body && JSON.stringify(body),
    })
  } catch {
    throw new Error('No se pudo conectar con el servidor')
  }

  // Token caducado o no válido: se cierra la sesión y se vuelve al login.
  // (Sin token, un 401 es "credenciales inválidas" del login y se muestra como un error normal.)
  if (res.status === 401 && token) {
    removeToken()
    location.href = '/login'
    return
  }

  if (res.status === 204) return null // DELETE correcto: no hay cuerpo
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error ?? 'Ha ocurrido un error')
  return data
}

// Validación en el cliente: las mismas reglas que el backend (tabla de validación del README).
// Devuelve un objeto { campo: 'mensaje' } con los campos que fallan; vacío si todo está bien.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PASSWORD = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,72}$/

export function validateCredentials({ email, password }) {
  const errors = {}
  if (!EMAIL.test(email) || email.length > 255) errors.email = 'Escribe un email válido'
  if (!PASSWORD.test(password)) {
    errors.password = 'De 8 a 72 caracteres, con al menos una mayúscula, una minúscula y un número'
  }
  return errors
}
