import { Router } from 'express';
import { Pool } from 'pg';
import { UsuarioRepositoryPg } from './UsuarioRepositoryPg';
import { TokenService } from '../application/TokenService';
import { LoginUseCase } from '../application/LoginUseCase';
import { CrearUsuarioUseCase } from '../application/CrearUsuarioUseCase';
import { ListarUsuariosUseCase } from '../application/ListarUsuariosUseCase';
import { DesactivarUsuarioUseCase } from '../application/DesactivarUsuarioUseCase';
import { CambiarPasswordUseCase } from '../application/CambiarPasswordUseCase';
import { AuthController } from './AuthController';
import { requireAuth } from '../middleware/requireAuth';
import { requireAdmin } from '../middleware/requireAdmin';

/**
 * Ensambla el módulo Auth e inyecta dependencias.
 *
 * Rutas registradas bajo /api/auth:
 *   POST   /login                          → público
 *   POST   /usuarios                       → [A+R]
 *   GET    /usuarios                       → [A+R]
 *   PATCH  /usuarios/:id/desactivar        → [A+R]
 *   POST   /usuarios/:id/cambiar-password  → [A] con lógica extra
 */
export function buildAuthRouter(pool: Pool): Router {
  const router = Router();

  const repo = new UsuarioRepositoryPg(pool);
  const tokenService = new TokenService();

  const controller = new AuthController(
    new LoginUseCase(repo, tokenService),
    new CrearUsuarioUseCase(repo),
    new ListarUsuariosUseCase(repo),
    new DesactivarUsuarioUseCase(repo),
    new CambiarPasswordUseCase(repo),
  );

  // [PUB] Login
  router.post('/login', controller.loginHandler);

  // [A+R] Gestión de usuarios
  router.post('/usuarios',                        requireAuth, requireAdmin, controller.crearHandler);
  router.get('/usuarios',                         requireAuth, requireAdmin, controller.listarHandler);
  router.patch('/usuarios/:id/desactivar',        requireAuth, requireAdmin, controller.desactivarHandler);

  // [A] Cambiar contraseña (lógica extra en el use case)
  router.post('/usuarios/:id/cambiar-password',   requireAuth, controller.cambiarPasswordHandler);

  return router;
}
