import express from 'express'
import cors from 'cors'
import db from './db.js'
import { authRouter, requireAuth, httpError } from './auth.js'

const { NODE_ENV = 'development', PORT = 3000, JWT_SECRET, CORS_ORIGIN } = process.env
if (!JWT_SECRET || JWT_SECRET.length < 32 || !CORS_ORIGIN) {
  console.error('Configuración inválida: faltan JWT_SECRET (32 caracteres o más) o CORS_ORIGIN. Revisa el .env')
  process.exit(1)
}

const app = express()
app.disable('x-powered-by')
app.use(cors({ origin: CORS_ORIGIN }))
app.use(express.json({ limit: '10kb' }))

// Logger: método, ruta, código de estado y duración. Nunca el body ni las cabeceras.
app.use((req, res, next) => {
  const start = Date.now()
  res.on('finish', () => console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - start}ms`))
  next()
})

app.use('/api/auth', authRouter)

// ---- CRUD de juegos: todas las consultas filtran por el usuario del token ----

const PLATFORMS = ['PC', 'PlayStation', 'Xbox', 'Switch', 'Otra']
const STATUSES = ['pendiente', 'jugando', 'terminado']
const COLUMNS = 'id, title, platform, status, created_at AS createdAt'

function readGame(body) {
  const title = typeof body?.title === 'string' ? body.title.trim() : ''
  const { platform, status = 'pendiente' } = body ?? {}
  if (!title || title.length > 100) throw httpError(400, 'El título es obligatorio (máximo 100 caracteres)')
  if (!PLATFORMS.includes(platform)) throw httpError(400, `La plataforma debe ser: ${PLATFORMS.join(', ')}`)
  if (!STATUSES.includes(status)) throw httpError(400, `El estado debe ser: ${STATUSES.join(', ')}`)
  return [title, platform, status]
}

function readId(param) {
  if (!/^[1-9]\d{0,9}$/.test(param)) throw httpError(400, 'Id no válido')
  return Number(param)
}

const notFound = () => httpError(404, 'Juego no encontrado')

app.get('/api/games', requireAuth, (req, res) => {
  const games = db.prepare(`SELECT ${COLUMNS} FROM games WHERE user_id = ? ORDER BY id DESC`).all(req.userId)
  res.json({ games })
})

app.get('/api/games/:id', requireAuth, (req, res) => {
  const game = db.prepare(`SELECT ${COLUMNS} FROM games WHERE id = ? AND user_id = ?`).get(readId(req.params.id), req.userId)
  if (!game) throw notFound()
  res.json({ game })
})

app.post('/api/games', requireAuth, (req, res) => {
  const game = db.prepare(`INSERT INTO games (title, platform, status, user_id) VALUES (?, ?, ?, ?) RETURNING ${COLUMNS}`)
    .get(...readGame(req.body), req.userId)
  res.status(201).json({ game })
})

app.put('/api/games/:id', requireAuth, (req, res) => {
  const game = db.prepare(`UPDATE games SET title = ?, platform = ?, status = ? WHERE id = ? AND user_id = ? RETURNING ${COLUMNS}`)
    .get(...readGame(req.body), readId(req.params.id), req.userId)
  if (!game) throw notFound()
  res.json({ game })
})

app.delete('/api/games/:id', requireAuth, (req, res) => {
  const { changes } = db.prepare('DELETE FROM games WHERE id = ? AND user_id = ?').run(readId(req.params.id), req.userId)
  if (!changes) throw notFound()
  res.status(204).end()
})

// ---- Errores ----

app.use((req, res) => res.status(404).json({ error: 'Ruta no encontrada' }))

// Express reconoce el manejador de errores porque tiene 4 parámetros
app.use((err, req, res, next) => {
  if (err.status && err.status < 500) {
    // Errores nuestros (httpError) y de express.json (JSON mal formado, body demasiado grande)
    const message = { 'entity.parse.failed': 'JSON mal formado', 'entity.too.large': 'Datos demasiado grandes' }[err.type] ?? err.message
    return res.status(err.status).json({ error: message })
  }
  console.error(NODE_ENV === 'production' ? err.message : err)
  res.status(500).json({ error: 'Error interno del servidor' })
})

app.listen(PORT, () => console.log(`API en http://localhost:${PORT}/api (${NODE_ENV})`))
