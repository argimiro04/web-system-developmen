import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { signUpSchema } from '../schemas/userSchema.js';
import * as userModel from '../models/userModel.js';

const SALT_ROUNDS = 10;

// Hash falso para comparar cuando el usuario no existe. Así /login tarda lo mismo
// exista o no el usuario, y no se puede averiguar qué usernames están registrados
// midiendo el tiempo de respuesta.
const DUMMY_HASH = bcrypt.hashSync('dummy-password', SALT_ROUNDS);

// POST /signup { username, password } → 201 { id, username }
export async function signUp(request, response) {
  // safeParse no lanza excepción: devuelve { data } o { error }.
  // Sin Content-Type, request.body es undefined y safeParse falla → 400 (no 500).
  const result = signUpSchema.safeParse(request.body);
  if (result.error) {
    return response.status(400).json({ error: 'invalid body', issues: result.error.issues });
  }
  const { username, password } = result.data;

  // Comprobación rápida para no gastar CPU en bcrypt si ya está cogido
  if (userModel.getUserByUsername(username)) {
    return response.status(409).json({ error: 'username already taken' });
  }

  // Solo se guarda el hash, nunca la contraseña
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  // createUser vuelve a comprobarlo (mientras se calculaba el hash otro registro pudo llegar antes)
  const user = userModel.createUser({ username, passwordHash });
  if (!user) {
    return response.status(409).json({ error: 'username already taken' });
  }

  response.status(201).json({ id: user.id, username: user.username });
}

// POST /login { username, password } → 200 { token, username }
export async function login(request, response) {
  const { username, password } = request.body ?? {};

  // Si no son strings (undefined, números, objetos...) no pueden ser credenciales válidas.
  // Además bcrypt.compare lanzaría un error con otros tipos → 500, y eso no puede pasar.
  if (typeof username !== 'string' || typeof password !== 'string') {
    return response.status(401).json({ error: 'invalid username or password' });
  }

  const user = userModel.getUserByUsername(username);
  const passwordCorrect = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);

  // Mismo mensaje para "no existe" y "contraseña mal": no damos pistas a un atacante
  if (!user || !passwordCorrect) {
    return response.status(401).json({ error: 'invalid username or password' });
  }

  // El token lleva id y username, va FIRMADO con SECRET (HS256) y caduca en 1 hora.
  // Se devuelve en el JSON (no en una cookie). El payload solo está codificado en
  // Base64, no cifrado: por eso nunca se mete la contraseña ni su hash.
  const token = jwt.sign({ id: user.id, username: user.username }, process.env.SECRET, {
    algorithm: 'HS256',
    expiresIn: '1h',
  });

  response.status(200).json({ token, username: user.username });
}

// GET /profile (protegida por requireAuth) → 200 { id, username } del dueño del token
export function getProfile(request, response) {
  // request.user lo ha dejado requireAuth tras verificar el token
  const user = userModel.getUserById(request.user.id);

  // Token válido pero usuario inexistente: pasa si el servidor se reinició
  // (los usuarios viven en memoria) → el token ya no identifica a nadie.
  if (!user) {
    return response.status(401).json({ error: 'invalid token' });
  }

  response.json({ id: user.id, username: user.username });
}
