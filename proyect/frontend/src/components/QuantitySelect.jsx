export const MAX_PER_LINE = 10

// REQ-FE-11 / REQ-FE-12: cantidad de 1 hasta min(stock, 10).
export default function QuantitySelect({ id, value, stock, onChange, label = 'Cantidad' }) {
  const max = Math.min(stock, MAX_PER_LINE)
  const options = Array.from({ length: max }, (_, i) => i + 1)
  return (
    <div className="quantity-select">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={(event) => onChange(Number(event.target.value))}>
        {options.map((n) => (
          <option key={n} value={n}>
            {n}
          </option>
        ))}
      </select>
    </div>
  )
}
