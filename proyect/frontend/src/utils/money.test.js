import { describe, expect, test } from 'vitest'
import { eurosToCents, formatCents, formatDate } from './money.js'

// Intl separa número y símbolo con un espacio duro (NBSP); \s lo incluye, así que lo normalizamos a espacio.
const plain = (text) => text.replace(/\s/g, ' ')

describe('REQ-FE-14: formatCents', () => {
  test('REQ-FE-14: 5999 céntimos se muestran como 59,99 €', () => {
    expect(plain(formatCents(5999))).toBe('59,99 €')
  })

  test('REQ-FE-14: importes enteros llevan dos decimales', () => {
    expect(plain(formatCents(1000))).toBe('10,00 €')
    expect(plain(formatCents(5))).toBe('0,05 €')
  })

  test('REQ-FE-14: importes grandes usan separador de miles es-ES', () => {
    expect(plain(formatCents(12345678))).toBe('123.456,78 €')
  })
})

describe('REQ-FE-14: eurosToCents', () => {
  test.each([
    ['59,99', 5999],
    ['59.99', 5999],
    ['59', 5900],
    ['59,9', 5990],
    ['0,05', 5],
    [' 12,50 ', 1250],
    ['0.10', 10],
  ])('REQ-FE-14: "%s" son %i céntimos (sin errores de coma flotante)', (input, expected) => {
    expect(eurosToCents(input)).toBe(expected)
  })

  test.each(['', 'abc', '12,345', '1.234,56', '-5', '12,', ',5', '1e3', null, undefined])(
    'REQ-FE-14: entrada no válida %j devuelve null',
    (input) => {
      expect(eurosToCents(input)).toBeNull()
    },
  )
})

describe('REQ-FE-14: formatDate', () => {
  test('REQ-FE-14: una fecha ISO se muestra en formato es-ES', () => {
    const text = formatDate('2026-12-01T10:00:00.000Z')
    expect(text).toMatch(/2026/)
    expect(text).toMatch(/dic/)
  })

  test('REQ-FE-14: una fecha no válida devuelve texto vacío', () => {
    expect(formatDate('no-es-fecha')).toBe('')
  })
})
