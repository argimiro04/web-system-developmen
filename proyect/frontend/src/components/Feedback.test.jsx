import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { ApiError } from '../api/client.js'
import ErrorMessage from './ErrorMessage.jsx'
import Loading from './Loading.jsx'

describe('REQ-FE-08: componentes de carga y error', () => {
  test('REQ-FE-08: Loading se anuncia como estado', () => {
    render(<Loading />)
    expect(screen.getByRole('status')).toHaveTextContent('Cargando')
  })

  test('REQ-FE-08: ErrorMessage muestra el message del backend como alerta', () => {
    render(<ErrorMessage error={new ApiError(409, 'Sin stock suficiente')} />)
    expect(screen.getByRole('alert')).toHaveTextContent('Sin stock suficiente')
  })

  test('REQ-FE-08: ErrorMessage sin error no pinta nada', () => {
    const { container } = render(<ErrorMessage error={null} />)
    expect(container).toBeEmptyDOMElement()
  })

  test('REQ-FE-08: un error que no es de la API muestra un mensaje genérico', () => {
    render(<ErrorMessage error={new Error('detalle interno')} />)
    expect(screen.getByRole('alert')).toHaveTextContent('Ha ocurrido un error inesperado')
    expect(screen.getByRole('alert')).not.toHaveTextContent('detalle interno')
  })

  test('REQ-FE-05: el mensaje se pinta como texto, no como HTML', () => {
    render(<ErrorMessage error={new ApiError(400, '<img src=x onerror=alert(1)>')} />)
    expect(screen.getByRole('alert')).toHaveTextContent('<img src=x onerror=alert(1)>')
    expect(document.querySelector('img')).toBeNull()
  })
})
