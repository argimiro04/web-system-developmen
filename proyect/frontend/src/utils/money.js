// REQ-FE-14: dinero en céntimos enteros (contrato con la API) y fechas ISO en formato es-ES.

const eurFormatter = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  useGrouping: 'always',
})

const dateFormatter = new Intl.DateTimeFormat('es-ES', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

/** 5999 → "59,99 €" */
export function formatCents(cents) {
  return eurFormatter.format(cents / 100)
}

// Euros con hasta 2 decimales, coma o punto como separador decimal, sin signo ni miles.
const EUROS_PATTERN = /^(\d+)(?:[.,](\d{1,2}))?$/

/**
 * "59,99" → 5999. Trocea el texto en vez de multiplicar por 100 para evitar
 * errores de coma flotante (0.29 * 100 = 28.999…). Devuelve null si no es válido.
 */
export function eurosToCents(text) {
  if (typeof text !== 'string') return null
  const match = EUROS_PATTERN.exec(text.trim())
  if (!match) return null
  const [, euros, decimals = ''] = match
  return Number(euros) * 100 + Number(decimals.padEnd(2, '0'))
}

/** "2026-12-01T10:00:00.000Z" → "1 dic 2026, 11:00" (zona horaria local). */
export function formatDate(iso) {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? '' : dateFormatter.format(date)
}
