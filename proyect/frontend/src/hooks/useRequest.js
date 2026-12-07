import { useCallback, useLayoutEffect, useRef, useState } from 'react'

/**
 * REQ-FE-08: envuelve una función asíncrona de la API con estado de carga y error.
 * `run(...args)` devuelve el resultado, o undefined si falla (el error queda en `error`).
 * Si se lanza otra petición antes de que acabe la anterior, la respuesta antigua se ignora.
 */
export function useRequest(fn) {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const lastCall = useRef(0)
  // Guarda la última versión de fn sin que run cambie en cada render.
  const fnRef = useRef(fn)
  useLayoutEffect(() => {
    fnRef.current = fn
  })

  const run = useCallback(async (...args) => {
    const callId = ++lastCall.current
    setLoading(true)
    setError(null)
    try {
      const result = await fnRef.current(...args)
      if (callId === lastCall.current) {
        setData(result)
        setLoading(false)
      }
      return result
    } catch (err) {
      if (callId === lastCall.current) {
        setError(err)
        setLoading(false)
      }
      return undefined
    }
  }, [])

  return { data, error, loading, run, setData }
}
