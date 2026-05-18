import { Request, Response, NextFunction } from 'express';
import { TokenService, TokenExpiredError, JsonWebTokenError } from '../application/TokenService';
import { Rol } from '../domain/Rol';

/**
 * Extiende el tipo Request de Express para incluir el usuario autenticado.
 * Disponible en todos los handlers que pasen por requireAuth.
 */
export interface UsuarioAutenticado {
  id: number;
  nombre: string;
  rol: Rol;
}

declare global {
  namespace Express {
    interface Request {
      usuario?: UsuarioAutenticado;
    }
  }
}

// Instancia singleton del TokenService — se inicializa una vez al cargar el módulo
let _tokenService: TokenService | null = null;

function getTokenService(): TokenService {
  if (!_tokenService) {
    _tokenService = new TokenService();
  }
  return _tokenService;
}

/**
 * Middleware requireAuth.
 *
 * Verifica que la request lleva un JWT válido en el header Authorization.
 * Si pasa, adjunta req.usuario = { id, nombre, rol }.
 * Si falla, responde 401 y corta la cadena.
 *
 * NO consulta la DB. NO verifica el rol.
 * Garantía: si next() se llama, req.usuario siempre existe.
 */
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers['authorization'];

  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Token requerido' });
    return;
  }

  const token = header.split(' ')[1];

  try {
    const usuario = getTokenService().verificar(token);
    req.usuario = usuario;
    next();
  } catch (err) {
    if (err instanceof TokenExpiredError) {
      res.status(401).json({ error: 'Token expirado' });
    } else if (err instanceof JsonWebTokenError) {
      res.status(401).json({ error: 'Token inválido' });
    } else {
      res.status(401).json({ error: 'Token inválido' });
    }
  }
}
