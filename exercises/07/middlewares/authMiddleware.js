import jwt from 'jsonwebtoken';

// Middleware propio de autenticación. Lee "Authorization: Bearer <token>",
// comprueba el token con jwt.verify y, si es bueno, deja los datos en request.user.
export const requireAuth = (request, response, next) => {
  const header = request.get('authorization') ?? '';
  const [scheme, token] = header.split(' ');

  if (scheme?.toLowerCase() !== 'bearer' || !token) {
    return response.status(401).json({ error: 'token missing' });
  }

  try {
    // jwt.verify (y NO jwt.decode, que no mira la firma). Lanza un error si la firma
    // es incorrecta, el token está manipulado o mal formado, o ha caducado.
    // `algorithms` fija el algoritmo permitido: así un token con alg "none"
    // (sin firma, el ataque de las diapositivas) se rechaza siempre.
    const payload = jwt.verify(token, process.env.SECRET, { algorithms: ['HS256'] });
    request.user = { id: payload.id, username: payload.username };
    next();
  } catch {
    // Cualquier fallo de verify es culpa del token → 401, nunca 500
    return response.status(401).json({ error: 'invalid token' });
  }
};
