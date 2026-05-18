import { Request, Response, NextFunction } from 'express';

/**
 * Middleware requireAdmin.
 *
 * Verifica que el usuario autenticado tiene rol='admin'.
 * SIEMPRE se usa después de requireAuth, nunca solo.
 *
 * Precondición: req.usuario existe (requireAuth ya corrió).
 * NO consulta la DB. NO verifica el token.
 */
export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!req.usuario || req.usuario.rol !== 'admin') {
    res.status(403).json({ error: 'Acceso restringido a administradores' });
    return;
  }
  next();
}
