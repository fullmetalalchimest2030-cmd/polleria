import jwt, { SignOptions, TokenExpiredError, JsonWebTokenError } from 'jsonwebtoken';
import { Rol } from '../domain/Rol';

export interface JwtPayload {
  sub: number;
  nombre: string;
  rol: Rol;
  iat?: number;
  exp?: number;
}

export interface UsuarioToken {
  id: number;
  nombre: string;
  rol: Rol;
}

/**
 * Servicio de firma y verificación de JWT.
 * Algoritmo: HS256. Expiración: 12 horas (cubre un turno completo).
 * Secret: variable de entorno AUTH_JWT_SECRET (mín. 32 chars).
 */
export class TokenService {
  private readonly secret: string;
  private readonly expiresIn: string;

  constructor() {
    const secret = process.env.AUTH_JWT_SECRET;
    if (!secret || secret.length < 32) {
      throw new Error(
        'AUTH_JWT_SECRET debe estar definido y tener al menos 32 caracteres',
      );
    }
    this.secret = secret;
    this.expiresIn = process.env.JWT_EXPIRES_IN ?? '12h';
  }

  firmar(usuario: UsuarioToken): string {
    const payload: JwtPayload = {
      sub: usuario.id,
      nombre: usuario.nombre,
      rol: usuario.rol,
    };
    const options: SignOptions = { expiresIn: this.expiresIn as SignOptions['expiresIn'] };
    return jwt.sign(payload, this.secret, options);
  }

  verificar(token: string): UsuarioToken {
    // Lanza TokenExpiredError o JsonWebTokenError si es inválido
    const payload = jwt.verify(token, this.secret) as JwtPayload;
    return {
      id: payload.sub,
      nombre: payload.nombre,
      rol: payload.rol,
    };
  }
}

// Re-exportar los tipos de error para usarlos en el middleware
export { TokenExpiredError, JsonWebTokenError };
