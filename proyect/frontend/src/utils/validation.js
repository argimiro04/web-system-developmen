// 🔒 REQ-FE-06: validación en el cliente con las mismas reglas que el backend.
// Es solo comodidad para el usuario: la validación que manda es la del backend (Zod).
// Cada función devuelve { campo: mensaje }; un objeto vacío significa que no hay errores.

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const NAME_MAX = 100
const PASSWORD_MIN = 8
const PASSWORD_MAX = 72 // límite de bcrypt (REQ-AUTH-02)

const text = (value) => (typeof value === 'string' ? value.trim() : '')

/** Devuelve el mensaje de la primera regla de REQ-AUTH-02 que no se cumple, o null. */
export function passwordProblem(password) {
  const value = typeof password === 'string' ? password : ''
  if (value.length < PASSWORD_MIN) return `La contraseña debe tener al menos ${PASSWORD_MIN} caracteres`
  if (value.length > PASSWORD_MAX) return `La contraseña no puede tener más de ${PASSWORD_MAX} caracteres`
  if (!/[A-Z]/.test(value)) return 'La contraseña debe incluir una mayúscula'
  if (!/[a-z]/.test(value)) return 'La contraseña debe incluir una minúscula'
  if (!/\d/.test(value)) return 'La contraseña debe incluir un número'
  return null
}

export const isValidEmail = (email) => EMAIL_PATTERN.test(text(email))

export function validateRegister({ name, email, password } = {}) {
  const errors = {}
  if (!text(name) || text(name).length > NAME_MAX) {
    errors.name = `El nombre es obligatorio (máximo ${NAME_MAX} caracteres)`
  }
  if (!isValidEmail(email)) errors.email = 'El email no es válido'
  const problem = passwordProblem(password)
  if (problem) errors.password = problem
  return errors
}

// En el login solo se exige que los campos estén rellenos: decir qué regla incumple
// una contraseña daría pistas a quien intenta adivinarla.
export function validateLogin({ email, password } = {}) {
  const errors = {}
  if (!text(email)) errors.email = 'Escribe tu email'
  if (typeof password !== 'string' || password === '') errors.password = 'Escribe tu contraseña'
  return errors
}

/** Convierte { campo: mensaje } en details [{ field, message }] (formato REQ-API-04). */
export const toDetails = (errors) => Object.entries(errors).map(([field, message]) => ({ field, message }))

/** Convierte los details de un 400 del backend en { campo: mensaje }. */
export const fromDetails = (details = []) =>
  Object.fromEntries(details.filter((d) => d?.field).map(({ field, message }) => [field, message]))
