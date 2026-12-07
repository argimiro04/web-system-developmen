import { describe, expect, test } from 'vitest'
import { safeImageUrl } from './images.js'

describe('REQ-FE-05: solo se cargan imágenes https', () => {
  test('REQ-FE-05: una URL https se acepta', () => {
    expect(safeImageUrl('https://cdn.example.com/a.png')).toBe('https://cdn.example.com/a.png')
  })

  test.each([
    'http://cdn.example.com/a.png',
    'javascript:alert(1)',
    'data:image/svg+xml;base64,PHN2Zz4=',
    '//cdn.example.com/a.png',
    'https://',
    'no es una url',
    '',
    null,
    undefined,
  ])('REQ-FE-05: %j se rechaza (null)', (url) => {
    expect(safeImageUrl(url)).toBeNull()
  })
})
