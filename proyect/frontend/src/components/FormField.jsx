// Campo de formulario accesible: <label> asociada y error/ayuda enlazados con aria-describedby
// (REQ-FE-06, REQ-FE-16). El texto se pinta siempre como texto, nunca como HTML.

export default function FormField({ id, label, error, hint, ...inputProps }) {
  const errorId = error ? `${id}-error` : null
  const hintId = hint ? `${id}-hint` : null
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined

  return (
    <div className={`form-field${error ? ' form-field--error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        name={id}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        {...inputProps}
      />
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
