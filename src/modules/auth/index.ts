// Auth module — public API
export { buildAuthRouter } from './infrastructure/AuthRouter';
export { requireAuth } from './middleware/requireAuth';
export { requireAdmin } from './middleware/requireAdmin';
export type { UsuarioAutenticado } from './middleware/requireAuth';
export type { Rol } from './domain/Rol';
