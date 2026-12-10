// "Base de datos" en memoria (el enunciado no pide BD): se pierde al reiniciar el servidor.
// Cada usuario es { id, username, passwordHash }. El hash NUNCA sale de este módulo
// hacia el cliente: lo controla el controlador devolviendo solo { id, username }.
let users = [];
let nextId = 1;

export function getUserByUsername(username) {
  return users.find((user) => user.username === username) ?? null;
}

export function getUserById(id) {
  return users.find((user) => user.id === id) ?? null;
}

// Devuelve null si el username ya existe. La comprobación y la inserción se hacen
// juntas y de forma síncrona: así dos registros simultáneos con el mismo nombre
// no pueden colarse los dos (entre ellos no se puede intercalar otra petición).
export function createUser({ username, passwordHash }) {
  if (getUserByUsername(username)) {
    return null;
  }
  const user = { id: nextId, username, passwordHash };
  nextId += 1;
  users = users.concat(user);
  return user;
}
