import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { ApiError } from '../api/client.js'
import { useRequest } from './useRequest.js'

function deferred() {
  let resolve
  let reject
  const promise = new Promise((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

describe('REQ-FE-08: estados de carga y error', () => {
  test('REQ-FE-08: loading es true mientras la petición está en curso', async () => {
    const pending = deferred()
    const { result } = renderHook(() => useRequest(() => pending.promise))

    expect(result.current.loading).toBe(false)
    act(() => {
      result.current.run()
    })
    expect(result.current.loading).toBe(true)

    await act(async () => pending.resolve([1, 2]))
    expect(result.current.loading).toBe(false)
    expect(result.current.data).toEqual([1, 2])
    expect(result.current.error).toBeNull()
  })

  test('REQ-FE-08: run devuelve el resultado y pasa los argumentos', async () => {
    const { result } = renderHook(() => useRequest(async (a, b) => a + b))
    let value
    await act(async () => {
      value = await result.current.run(2, 3)
    })
    expect(value).toBe(5)
    expect(result.current.data).toBe(5)
  })

  test('REQ-FE-08: si falla, guarda el ApiError y run devuelve undefined', async () => {
    const apiError = new ApiError(409, 'Sin stock suficiente')
    const { result } = renderHook(() =>
      useRequest(async () => {
        throw apiError
      }),
    )
    let value = 'sin tocar'
    await act(async () => {
      value = await result.current.run()
    })
    expect(value).toBeUndefined()
    expect(result.current.error).toBe(apiError)
    expect(result.current.loading).toBe(false)
  })

  test('REQ-FE-08: una respuesta antigua no pisa a la más reciente', async () => {
    const first = deferred()
    const second = deferred()
    const calls = [first, second]
    const { result } = renderHook(() => useRequest(() => calls.shift().promise))

    act(() => {
      result.current.run()
      result.current.run()
    })
    await act(async () => second.resolve('nueva'))
    await act(async () => first.resolve('antigua'))

    await waitFor(() => expect(result.current.data).toBe('nueva'))
    expect(result.current.loading).toBe(false)
  })
})
