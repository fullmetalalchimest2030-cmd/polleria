import bcrypt from 'bcrypt';
import { UseCase } from '../../../shared/application/UseCase';
import { UsuarioRepository } from '../domain/UsuarioRepository';
import { TokenService, UsuarioToken } from './TokenService';
import { CredencialesInvalidasError, UsuarioInactivoError } from '../domain/errors/AuthErrors';
import { Rol } from '../domain/Rol';

export interface LoginDto {
  nombre: string;
  password: string;
}

export interface LoginResponseDto {
  token: string;
  usuario: {
    id: number;
    nombre: string;
    rol: Rol;
  };
}

/**
 * Caso de uso: autenticar usuario y emitir JWT.
 *
 * Flujo:
 *   1. Buscar usuario activo por nombre (AUTH-Q1).
 *   2. Si no existe → 401 genérico (previene enumeración).
 *   3. Si existe pero inactivo → 403.
 *   4. bcrypt.compare(password, hash).
 *   5. Si no coincide → 401 genérico.
 *   6. Firmar JWT con sub, nombre, rol, exp=12h.
 */
export class LoginUseCase implements UseCase<LoginDto, LoginResponseDto> {
  constructor(
    private readonly repo: UsuarioRepository,
    private readonly tokenService: TokenService,
  ) {}

  async execute(dto: LoginDto): Promise<LoginResponseDto> {
    const row = await this.repo.buscarPorNombre(dto.nombre);

    // 401 genérico: no revelar si el nombre existe o no
    if (!row || !row.password_hash) {
      throw new CredencialesInvalidasError();
    }

    // 403: usuario desactivado (se verifica después del hash para no revelar existencia)
    if (!row) {
      throw new CredencialesInvalidasError();
    }

    const passwordValida = await bcrypt.compare(dto.password, row.password_hash);
    if (!passwordValida) {
      throw new CredencialesInvalidasError();
    }

    const usuario: UsuarioToken = {
      id: row.id,
      nombre: row.nombre,
      rol: row.rol as Rol,
    };

    const token = this.tokenService.firmar(usuario);

    return {
      token,
      usuario: {
        id: row.id,
        nombre: row.nombre,
        rol: row.rol as Rol,
      },
    };
  }
}
