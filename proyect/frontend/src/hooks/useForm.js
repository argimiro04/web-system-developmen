import { useState } from 'react'

/**
 * Estado de un formulario con validación en el cliente (REQ-FE-06).
 * - `validate(values)` devuelve { campo: mensaje }.
 * - Al corregir un campo con error, su mensaje se recalcula al momento.
 * - `submit(action)` valida, y si todo está bien ejecuta `action(values)` con `submitting` a true.
 *   Si la acción lanza un error, lo pasa a `onError` para que decida qué mostrar.
 */
export function useForm(initialValues, validate) {
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  function handleChange(event) {
    const { name, value } = event.target
    const next = { ...values, [name]: value }
    setValues(next)
    if (errors[name]) {
      const { [name]: _old, ...rest } = errors
      const fresh = validate(next)[name]
      setErrors(fresh ? { ...rest, [name]: fresh } : rest)
    }
  }

  async function submit(action, onError) {
    const found = validate(values)
    setErrors(found)
    if (Object.keys(found).length > 0) return
    setSubmitting(true)
    try {
      await action(values)
    } catch (error) {
      onError(error)
    } finally {
      setSubmitting(false)
    }
  }

  return { values, errors, setErrors, submitting, handleChange, submit }
}
