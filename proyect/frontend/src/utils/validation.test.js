import { describe, expect, test } from 'vitest'
import { passwordProblem, validateLogin, validateRegister } from './validation.js'

const valid = { name: 'Ana', email: 'ana@tienda.test', password: 'Segura123' }

describe('REQ-FE-06: contraseña con las reglas de REQ-AUTH-02', () => {
  test('REQ-FE-06: una contraseña que cumple todas las reglas no tiene problemas', () => {
    expect(passwordProblem('Segura123')).toBeNull()
  })

  test.each([
    ['Ab1', 'al menos 8 caracteres'],
    [`Aa1${'x'.repeat(70)}`, 'más de 72 caracteres'],
    ['segura123', 'una mayúscula'],
    ['SEGURA123', 'una minúscula'],
    ['SeguraSegura', 'un número'],
    ['', 'al menos 8 caracteres'],
  ])('REQ-FE-06: "%s" indica la regla que falla (%s)', (password, rule) => {
    expect(passwordProblem(password)).toContain(rule)
  })

  test('REQ-FE-06: 72 caracteres exactos se aceptan (límite de bcrypt)', () => {
    expect(passwordProblem(`Aa1${'x'.repeat(69)}`)).toBeNull()
  })
})

describe('REQ-FE-06: validación del registro', () => {
  test('REQ-FE-06: datos válidos no devuelven errores', () => {
    expect(validateRegister(valid)).toEqual({})
  })

  test('REQ-FE-06: cada campo inválido tiene su mensaje', () => {
    const errors = validateRegister({ name: '   ', email: 'no-es-email', password: 'corta' })
    expect(Object.keys(errors).sort()).toEqual(['email', 'name', 'password'])
    expect(errors.password).toContain('8 caracteres')
  })

  test('REQ-FE-06: el nombre no puede pasar de 100 caracteres', () => {
    expect(validateRegister({ ...valid, name: 'a'.repeat(101) })).toHaveProperty('name')
  })

  test.each(['ana@', '@tienda.test', 'ana tienda@test.com', 'ana@tienda'])('REQ-FE-06: "%s" no es un email válido', (email) => {
    expect(validateRegister({ ...valid, email })).toHaveProperty('email')
  })

  test('REQ-FE-06: el email admite espacios alrededor (se recortan)', () => {
    expect(validateRegister({ ...valid, email: '  ana@tienda.test ' })).toEqual({})
  })
})

describe('REQ-FE-06: validación del login', () => {
  test('REQ-FE-06: email y contraseña son obligatorios', () => {
    expect(Object.keys(validateLogin({ email: '', password: '' })).sort()).toEqual(['email', 'password'])
  })

  test('REQ-FE-06: en el login no se comprueban las reglas de complejidad (no da pistas)', () => {
    expect(validateLogin({ email: 'ana@tienda.test', password: 'x' })).toEqual({})
  })
})
