import { useState } from 'react'
import { useForm } from '../hooks/useForm.js'
import { CATEGORIES } from '../utils/categories.js'
import { fromDetails, productToForm, toProductPayload, validateProduct } from '../utils/validation.js'
import ErrorMessage from './ErrorMessage.jsx'
import FormField from './FormField.jsx'

const EMPTY = { category: '', name: '', description: '', price: '', stock: '', image_url: '' }

// En la API el precio se llama price_cents; en el formulario, price (en euros).
const FORM_FIELD = { price_cents: 'price' }

function detailsToErrors(details) {
  return Object.fromEntries(
    Object.entries(fromDetails(details)).map(([field, message]) => [FORM_FIELD[field] ?? field, message]),
  )
}

/**
 * REQ-FE-06 / REQ-FE-07: crear o editar un producto.
 * `onSubmit(payload)` recibe el body de la API (precio en céntimos). Si lanza un ApiError 400 con
 * details, cada mensaje se muestra junto a su campo; cualquier otro error, como alerta.
 */
export default function ProductForm({ title, product, onSubmit, onCancel }) {
  const [submitError, setSubmitError] = useState(null)
  const { values, errors, setErrors, submitting, handleChange, submit } = useForm(
    product ? productToForm(product) : EMPTY,
    validateProduct,
  )

  function handleSubmit(event) {
    event.preventDefault()
    setSubmitError(null)
    submit(
      (formValues) => onSubmit(toProductPayload(formValues)),
      (error) => {
        if (error?.status === 400 && error.details?.length) setErrors(detailsToErrors(error.details))
        else setSubmitError(error)
      },
    )
  }

  return (
    <form className="product-form" onSubmit={handleSubmit} noValidate aria-labelledby="product-form-title">
      <h2 id="product-form-title">{title}</h2>
      <FormField
        id="category"
        label="Categoría"
        as="select"
        value={values.category}
        onChange={handleChange}
        error={errors.category}
      >
        <option value="">Elige una categoría</option>
        {CATEGORIES.map(({ slug, name }) => (
          <option key={slug} value={slug}>
            {name}
          </option>
        ))}
      </FormField>
      <FormField id="name" label="Nombre" maxLength={120} value={values.name} onChange={handleChange} error={errors.name} />
      <FormField
        id="description"
        label="Descripción"
        as="textarea"
        rows={4}
        value={values.description}
        onChange={handleChange}
        error={errors.description}
      />
      <FormField
        id="price"
        label="Precio (€)"
        inputMode="decimal"
        value={values.price}
        onChange={handleChange}
        error={errors.price}
      />
      <FormField
        id="stock"
        label="Stock"
        inputMode="numeric"
        value={values.stock}
        onChange={handleChange}
        error={errors.stock}
      />
      <FormField
        id="image_url"
        label="URL de la imagen"
        type="url"
        value={values.image_url}
        onChange={handleChange}
        error={errors.image_url}
        hint="Opcional. Solo direcciones https://; si se deja vacía se usa la imagen de la categoría."
      />
      <ErrorMessage error={submitError} />
      <div className="form-actions">
        <button type="submit" className="button button--primary" disabled={submitting}>
          {submitting ? 'Guardando…' : 'Guardar'}
        </button>
        <button type="button" className="button" onClick={onCancel} disabled={submitting}>
          Cancelar
        </button>
      </div>
    </form>
  )
}
