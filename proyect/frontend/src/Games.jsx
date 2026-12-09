import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { api, getToken, removeToken } from './api.js'

// Valores permitidos (los mismos que acepta el backend).
const PLATFORMS = ['PC', 'PlayStation', 'Xbox', 'Switch', 'Otra']
const STATUSES = { pendiente: 'Pendiente', jugando: 'Jugando', terminado: 'Terminado' }
const EMPTY = { title: '', platform: 'PC', status: 'pendiente' }

// Validación en el cliente: mismas reglas que el backend. Devuelve { campo: 'mensaje' }.
function validateGame({ title, platform, status }) {
  const errors = {}
  const clean = title.trim()
  if (clean.length < 1 || clean.length > 100) errors.title = 'El título es obligatorio (máximo 100 caracteres)'
  if (!PLATFORMS.includes(platform)) errors.platform = 'Elige una plataforma'
  if (!(status in STATUSES)) errors.status = 'Elige un estado'
  return errors
}

// Página / (protegida): dashboard con el CRUD de la lista de juegos.
export default function Games() {
  const navigate = useNavigate()
  const [games, setGames] = useState([])
  const [loading, setLoading] = useState(true) // cargando la lista
  const [error, setError] = useState('') // error al cargar o al borrar
  const [form, setForm] = useState(EMPTY)
  const [editingId, setEditingId] = useState(null) // null = creando; un id = editando ese juego
  const [errors, setErrors] = useState({}) // errores de validación del formulario
  const [formError, setFormError] = useState('') // error de la API al guardar
  const [saving, setSaving] = useState(false)

  // READ: al entrar se pide la lista una vez ([] = solo al montar el componente).
  useEffect(() => {
    if (!getToken()) return
    // useEffect no puede ser async directamente, así que se define la función dentro y se llama.
    async function loadGames() {
      try {
        const data = await api('/games')
        if (data) setGames(data.games)
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    loadGames()
  }, [])

  // Ruta protegida: sin token no se entra, se redirige a /login.
  // (Si el token ha caducado, el primer 401 de la API también manda al login: ver api.js.)
  // Va después de los hooks porque React exige llamarlos siempre en el mismo orden.
  if (!getToken()) return <Navigate to="/login" replace />

  // Logout: no hay endpoint en la API, basta con borrar el token.
  function logout() {
    removeToken()
    navigate('/login')
  }

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  function resetForm() {
    setForm(EMPTY)
    setEditingId(null)
    setErrors({})
    setFormError('')
  }

  // CREATE y UPDATE: el mismo formulario sirve para las dos cosas según editingId.
  async function handleSubmit(e) {
    e.preventDefault()
    const found = validateGame(form)
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setSaving(true)
    setFormError('')
    const body = { ...form, title: form.title.trim() }
    try {
      if (editingId) {
        const { game } = await api(`/games/${editingId}`, { method: 'PUT', body })
        // Se sustituye el juego editado sin mutar el array (map crea uno nuevo).
        setGames(games.map((g) => (g.id === game.id ? game : g)))
      } else {
        const { game } = await api('/games', { method: 'POST', body })
        setGames([game, ...games]) // el más nuevo, el primero (como lo ordena la API)
      }
      resetForm()
    } catch (err) {
      setFormError(err.message)
    } finally {
      setSaving(false)
    }
  }

  // Pasa los datos del juego al formulario para editarlo.
  function startEdit(game) {
    setForm({ title: game.title, platform: game.platform, status: game.status })
    setEditingId(game.id)
    setErrors({})
    setFormError('')
    document.getElementById('title').focus() // lleva al formulario, que está arriba
  }

  // Atajo para marcar un juego como terminado: es un UPDATE (PUT) que solo cambia el estado.
  async function markFinished(game) {
    setError('')
    try {
      const { game: updated } = await api(`/games/${game.id}`, {
        method: 'PUT',
        body: { title: game.title, platform: game.platform, status: 'terminado' },
      })
      setGames(games.map((g) => (g.id === updated.id ? updated : g)))
    } catch (err) {
      setError(err.message)
    }
  }

  // DELETE: pide confirmación antes de borrar.
  async function handleDelete(game) {
    if (!window.confirm(`¿Borrar "${game.title}"?`)) return
    setError('')
    try {
      await api(`/games/${game.id}`, { method: 'DELETE' })
      setGames(games.filter((g) => g.id !== game.id))
      if (editingId === game.id) resetForm()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <>
      <header className="topbar">
        <strong>GameList</strong>
        <button type="button" onClick={logout}>Cerrar sesión</button>
      </header>

      <main className="games">
        <h1>Mis juegos</h1>

        <form className="game-form" onSubmit={handleSubmit} noValidate>
          <h2>{editingId ? 'Editar juego' : 'Añadir juego'}</h2>

          <label htmlFor="title">Título</label>
          <input id="title" name="title" value={form.title} onChange={handleChange} maxLength={100}
            aria-invalid={Boolean(errors.title)} aria-describedby="title-error" />
          {errors.title && <p id="title-error" className="field-error">{errors.title}</p>}

          <label htmlFor="platform">Plataforma</label>
          <select id="platform" name="platform" value={form.platform} onChange={handleChange}>
            {PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          {errors.platform && <p className="field-error">{errors.platform}</p>}

          <label htmlFor="status">Estado</label>
          <select id="status" name="status" value={form.status} onChange={handleChange}>
            {Object.entries(STATUSES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          {errors.status && <p className="field-error">{errors.status}</p>}

          {formError && <p className="error" role="alert">{formError}</p>}
          <div className="actions">
            <button type="submit" disabled={saving}>{saving ? 'Guardando...' : 'Guardar'}</button>
            {editingId && <button type="button" className="secondary" onClick={resetForm}>Cancelar</button>}
          </div>
        </form>

        {error && <p className="error" role="alert">{error}</p>}

        {/* Estados de la lista: cargando, vacía o con juegos. */}
        {loading ? (
          <p>Cargando...</p>
        ) : games.length === 0 ? (
          <p>Todavía no tienes juegos en tu lista.</p>
        ) : (
          <ul className="game-list">
            {games.map((game) => (
              <li key={game.id} className="game">
                <div>
                  {/* Texto normal de React: el título lo escribe el usuario y React lo escapa. */}
                  <h3>{game.title}</h3>
                  <p>{game.platform} · <span className={`status status--${game.status}`}>{STATUSES[game.status]}</span></p>
                </div>
                <div className="actions">
                  {/* Solo se ofrece si el juego aún no está terminado. */}
                  {game.status !== 'terminado' && (
                    <button type="button" className="success" onClick={() => markFinished(game)}
                      aria-label={`Marcar ${game.title} como terminado`}>✓ Terminado</button>
                  )}
                  <button type="button" className="secondary" onClick={() => startEdit(game)}
                    aria-label={`Editar ${game.title}`}>Editar</button>
                  <button type="button" className="danger" onClick={() => handleDelete(game)}
                    aria-label={`Borrar ${game.title}`}>Borrar</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  )
}
