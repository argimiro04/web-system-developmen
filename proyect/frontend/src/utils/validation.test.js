import { describe, expect, test } from 'vitest'
import { passwordProblem, productToForm, toProductPayload, validateLogin, validateProduct, validateRegister } from './validation.js'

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

const validProduct = {
  category: 'consolas',
  name: 'Xbox Series S 512 GB',
  description: 'Consola de prueba.',
  price: '199,90',
  stock: '7',
  image_url: '',
}

describe('REQ-FE-06: validación del producto (admin)', () => {
  test('REQ-FE-06: un producto válido no tiene errores', () => {
    expect(validateProduct(validProduct)).toEqual({})
  })

  test('REQ-FE-06: un formulario vacío tiene un mensaje por cada campo obligatorio', () => {
    const errors = validateProduct({ category: '', name: '', description: '', price: '', stock: '', image_url: '' })
    expect(Object.keys(errors).sort()).toEqual(['category', 'description', 'name', 'price', 'stock'])
    expect(errors.category).toBe('Elige una categoría')
    expect(errors.name).toBe('El nombre es obligatorio (máximo 120 caracteres)')
    expect(errors.description).toBe('La descripción es obligatoria')
  })

  test('REQ-FE-06: la categoría tiene que ser una de las 3', () => {
    expect(validateProduct({ ...validProduct, category: 'ropa' }).category).toBe('Elige una categoría')
  })

  test('REQ-FE-06: el nombre no puede pasar de 120 caracteres', () => {
    expect(validateProduct({ ...validProduct, name: 'a'.repeat(120) })).toEqual({})
    expect(validateProduct({ ...validProduct, name: 'a'.repeat(121) }).name).toBeDefined()
    expect(validateProduct({ ...validProduct, name: '   ' }).name).toBeDefined()
  })

  test.each(['0', '0,00', '-5', '12,345', 'abc', '1.234,56'])('REQ-FE-06: el precio "%s" no es válido', (price) => {
    expect(validateProduct({ ...validProduct, price }).price).toBe(
      'El precio debe ser mayor que 0, con hasta 2 decimales',
    )
  })

  test.each(['59,99', '59.9', '60', '0,01'])('REQ-FE-06: el precio "%s" es válido', (price) => {
    expect(validateProduct({ ...validProduct, price }).price).toBeUndefined()
  })

  test.each(['-1', '2.5', '', 'diez'])('REQ-FE-06: el stock "%s" no es válido', (stock) => {
    expect(validateProduct({ ...validProduct, stock }).stock).toBe('El stock debe ser un entero mayor o igual que 0')
  })

  test('REQ-FE-06: un stock de 0 es válido', () => {
    expect(validateProduct({ ...validProduct, stock: '0' }).stock).toBeUndefined()
  })

  test.each(['', 'https://cdn.example.com/a.png'])('REQ-FE-06: la imagen "%s" es válida', (image_url) => {
    expect(validateProduct({ ...validProduct, image_url }).image_url).toBeUndefined()
  })

  test.each(['http://cdn.example.com/a.png', 'javascript:alert(1)', 'data:image/png;base64,AAAA', 'imagen.png'])(
    'REQ-FE-06: la imagen "%s" no es válida (solo https)',
    (image_url) => {
      expect(validateProduct({ ...validProduct, image_url }).image_url).toBe('La imagen debe ser una URL https')
    },
  )
})

describe('REQ-FE-07: conversión entre el formulario y la API', () => {
  test('REQ-FE-07: el precio en euros se envía en céntimos y el stock como entero', () => {
    expect(toProductPayload({ ...validProduct, name: '  Xbox Series S 512 GB  ', image_url: '  ' })).toEqual({
      category: 'consolas',
      name: 'Xbox Series S 512 GB',
      description: 'Consola de prueba.',
      price_cents: 19990,
      stock: 7,
      image_url: null,
    })
  })

  test('REQ-FE-07: un producto de la API se pasa al formulario con el precio en euros', () => {
    const product = {
      id: 5,
      category: 'consolas',
      name: 'PlayStation 5 Digital Edition',
      description: 'Consola.',
      price_cents: 49905,
      stock: 5,
      image_url: null,
    }
    expect(productToForm(product)).toEqual({
      category: 'consolas',
      name: 'PlayStation 5 Digital Edition',
      description: 'Consola.',
      price: '499,05',
      stock: '5',
      image_url: '',
    })
  })
})
