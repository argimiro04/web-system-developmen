// 🔒 REQ-FE-06: validación en el cliente con las mismas reglas que el backend.
// Es solo comodidad para el usuario: la validación que manda es la del backend (Zod).
// Cada función devuelve { campo: mensaje }; un objeto vacío significa que no hay errores.

import { findCategory } from './categories.js'
import { safeImageUrl } from './images.js'
import { eurosToCents } from './money.js'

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

// ---------- Producto (admin). Reglas provisionales de la spec 05 hasta que exista 04-catalogo.md ----------

const PRODUCT_NAME_MAX = 120
const STOCK_PATTERN = /^\d+$/

/**
 * Valida los valores del formulario de producto (todo texto, el precio en euros).
 * Devuelve { campo: mensaje } con los nombres de campo del formulario (`price`, no `price_cents`).
 */
export function validateProduct({ category, name, description, price, stock, image_url } = {}) {
  const errors = {}
  if (!findCategory(category)) errors.category = 'Elige una categoría'
  if (!text(name) || text(name).length > PRODUCT_NAME_MAX) {
    errors.name = `El nombre es obligatorio (máximo ${PRODUCT_NAME_MAX} caracteres)`
  }
  if (!text(description)) errors.description = 'La descripción es obligatoria'
  if (!(eurosToCents(price) > 0)) errors.price = 'El precio debe ser mayor que 0, con hasta 2 decimales'
  if (!STOCK_PATTERN.test(text(stock))) errors.stock = 'El stock debe ser un entero mayor o igual que 0'
  // 🔒 REQ-FE-05: solo URLs https, igual que al pintar la imagen.
  if (text(image_url) && !safeImageUrl(text(image_url))) errors.image_url = 'La imagen debe ser una URL https'
  return errors
}

/** Valores del formulario (ya validados) → body de POST/PUT /api/products. */
export function toProductPayload(values) {
  return {
    category: values.category,
    name: text(values.name),
    description: text(values.description),
    price_cents: eurosToCents(values.price),
    stock: Number(text(values.stock)),
    image_url: text(values.image_url) || null,
  }
}

/** Producto de la API → valores del formulario de edición (precio en euros con coma). */
export function productToForm(product) {
  const euros = Math.trunc(product.price_cents / 100)
  const cents = String(product.price_cents % 100).padStart(2, '0')
  return {
    category: product.category,
    name: product.name,
    description: product.description,
    price: `${euros},${cents}`,
    stock: String(product.stock),
    image_url: product.image_url ?? '',
  }
}

/** Convierte { campo: mensaje } en details [{ field, message }] (formato REQ-API-04). */
export const toDetails = (errors) => Object.entries(errors).map(([field, message]) => ({ field, message }))

/** Convierte los details de un 400 del backend en { campo: mensaje }. */
export const fromDetails = (details = []) =>
  Object.fromEntries(details.filter((d) => d?.field).map(({ field, message }) => [field, message]))
