import { Router } from 'express';
import { signUp, login, getProfile } from '../controllers/authController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';

const authRouter = Router();

authRouter.post('/signup', signUp);
authRouter.post('/login', login);
// requireAuth se ejecuta ANTES del controlador: si el token no vale, responde 401
// y getProfile ni se llega a ejecutar.
authRouter.get('/profile', requireAuth, getProfile);

export default authRouter;
