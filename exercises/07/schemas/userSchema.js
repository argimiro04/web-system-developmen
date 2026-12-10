import * as z from 'zod';

// Validación del body de POST /signup.
// bcrypt solo usa los primeros 72 bytes de la contraseña; por eso ponemos un máximo
// (y de paso evitamos hashear textos enormes, que es una forma barata de saturar el servidor).
export const signUpSchema = z.object({
  username: z.string().trim().min(3, 'Username must be at least 3 characters').max(50),
  password: z.string().min(8, 'Password must be at least 8 characters').max(72),
});
