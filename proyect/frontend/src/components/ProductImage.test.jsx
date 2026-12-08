import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import ProductImage from './ProductImage.jsx'

const base = { name: 'PlayStation 5 Digital Edition', category: 'consolas' }

function src() {
  return screen.getByRole('img', { name: 'PlayStation 5 Digital Edition' }).getAttribute('src')
}

describe('REQ-FE-05: imágenes de producto solo por https', () => {
  test('REQ-FE-05: una image_url https se usa tal cual', () => {
    render(<ProductImage product={{ ...base, image_url: 'https://cdn.example.com/nebula.png' }} />)
    expect(src()).toBe('https://cdn.example.com/nebula.png')
  })

  test.each([
    ['http', 'http://cdn.example.com/nebula.png'],
    ['javascript:', 'javascript:alert(1)'],
    ['data:', 'data:image/svg+xml,<svg onload="alert(1)"/>'],
    ['null', null],
  ])('REQ-FE-05: con una image_url %s se usa la imagen por defecto de la categoría', (_label, url) => {
    render(<ProductImage product={{ ...base, image_url: url }} />)
    expect(src()).not.toBe(url)
    expect(src()).toContain('consolas')
  })

  test('REQ-FE-16: la imagen tiene como alt el nombre del producto', () => {
    render(<ProductImage product={{ ...base, image_url: null }} />)
    expect(screen.getByAltText('PlayStation 5 Digital Edition')).toBeInTheDocument()
  })
})
