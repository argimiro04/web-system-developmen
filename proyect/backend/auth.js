import { Router } from 'express'
import jwt from 'jsonwebtoken'
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import db from './db.js'

// Error con código HTTP: el manejador de errores de index.js lo convierte en { error: message }.
export const httpError = (status, message) => Object.assign(new Error(message), { status })

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PASSWORD = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,72}$/

// Contraseñas: scrypt con sal aleatoria, guardado como "sal:hash".
function hashPassword(password, salt = randomBytes(16).toString('hex')) {
  return `${salt}:${scryptSync(password, salt, 64).toString('hex')}`
}
function checkPassword(password, stored) {
  const [salt, hash] = stored.split(':')
  return timingSafeEqual(Buffer.from(hash, 'hex'), scryptSync(password, salt, 64))
}
// Si el email no existe se compara igualmente con este hash, para que la respuesta
// tarde lo mismo y no revele qué emails están registrados.
const DUMMY_HASH = hashPassword('dummy-password')

function readCredentials(body) {
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body?.password === 'string' ? body.password : ''
  if (!EMAIL.test(email) || email.length > 255) throw httpError(400, 'Email no válido')
  return { email, password }
}

export const authRouter = Router()

authRouter.post('/register', (req, res) => {
  const { email, password } = readCredentials(req.body)
  if (!PASSWORD.test(password)) {
    throw httpError(400, 'La contraseña debe tener de 8 a 72 caracteres, una mayúscula, una minúscula y un número')
  }
  try {
    const user = db.prepare('INSERT INTO users (email, password_hash) VALUES (?, ?) RETURNING id, email')
      .get(email, hashPassword(password))
    res.status(201).json({ user })
  } catch (err) {
    if (err.errcode === 2067) throw httpError(409, 'El email ya está registrado') // SQLITE_CONSTRAINT_UNIQUE
    throw err
  }
})

authRouter.post('/login', (req, res) => {
  const { email, password } = readCredentials(req.body)
  const user = db.prepare('SELECT id, email, password_hash FROM users WHERE email = ?').get(email)
  const valid = checkPassword(password, user?.password_hash ?? DUMMY_HASH)
  if (!user || !valid) throw httpError(401, 'Credenciales inválidas')
  const token = jwt.sign({ sub: String(user.id) }, process.env.JWT_SECRET, { algorithm: 'HS256', expiresIn: '1h' })
  res.json({ token, user: { id: user.id, email: user.email } })
})

// Middleware para las rutas protegidas: exige "Authorization: Bearer <token>" válido.
export function requireAuth(req, res, next) {
  const [scheme, token] = (req.get('Authorization') ?? '').split(' ')
  try {
    if (scheme !== 'Bearer' || !token) throw new Error()
    req.userId = Number(jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] }).sub)
  } catch {
    throw httpError(401, 'Token inválido o caducado')
  }
  next()
}
