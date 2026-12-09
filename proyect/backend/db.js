import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'

// Abre (o crea) el archivo SQLite y aplica el esquema.
const db = new DatabaseSync(process.env.DB_FILE || 'gamelist.db')
db.exec('PRAGMA foreign_keys = ON') // SQLite no comprueba las FK si no se activa
db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'))

export default db
