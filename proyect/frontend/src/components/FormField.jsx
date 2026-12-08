// Campo de formulario accesible: <label> asociada y error/ayuda enlazados con aria-describedby
// (REQ-FE-06, REQ-FE-16). El texto se pinta siempre como texto, nunca como HTML.
// `as` elige el control: 'input' (por defecto), 'select' (con <option> como children) o 'textarea'.

export default function FormField({ id, label, error, hint, as: Control = 'input', children, ...controlProps }) {
  const errorId = error ? `${id}-error` : null
  const hintId = hint ? `${id}-hint` : null
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined

  return (
    <div className={`form-field${error ? ' form-field--error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      <Control
        id={id}
        name={id}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        {...controlProps}
      >
        {children}
      </Control>
      {error && (
        <p id={errorId} className="field-error">
          {error}
        </p>
      )}
      {hint && (
        <p id={hintId} className="field-hint">
          {hint}
        </p>
      )}
    </div>
  )
}
