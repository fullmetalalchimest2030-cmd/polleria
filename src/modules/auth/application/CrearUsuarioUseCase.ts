import bcrypt from 'bcrypt';
import { UseCase } from '../../../shared/application/UseCase';
import { UsuarioRepository } from '../domain/UsuarioRepository';
import { Usuario } from '../domain/Usuario';
import {
  NombreUsuarioDuplicadoError,
  PasswordDemasiadoCortaError,
} from '../domain/errors/AuthErrors';
import { Rol, esRolValido } from '../domain/Rol';

const BCRYPT_ROUNDS = 10;
const PASSWORD_MIN_LENGTH = 6;

export interface CrearUsuarioDto {
  nombre: string;
  password: string;
  rol: Rol;
}

export interface CrearUsuarioResponseDto {
  id: number;
  nombre: string;
  rol: Rol;
  activo: true;
}

/**
 * Caso de uso: crear nuevo usuario (solo admin).
 * El rol admin se valida en el controller/middleware.
 *
 * Flujo:
 *   1. Validar password mínimo 6 chars.
 *   2. Validar rol válido.
 *   3. bcrypt.hash(password, 10).
 *   4. Insertar en DB (AUTH-Q2).
 *   5. Si viola UNIQUE → 409.
 */
export class CrearUsuarioUseCase implements UseCase<CrearUsuarioDto, CrearUsuarioResponseDto> {
  constructor(private readonly repo: UsuarioRepository) {}

  async execute(dto: CrearUsuarioDto): Promise<CrearUsuarioResponseDto> {
    // 422: password muy corto
    if (!dto.password || dto.password.length < PASSWORD_MIN_LENGTH) {
      throw new PasswordDemasiadoCortaError();
    }

    // 422: rol inválido
    if (!esRolValido(dto.rol)) {
      throw new Error(`Rol inválido. Válidos: admin, cajero`);
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);

    const usuario = Usuario.crear({
      nombre: dto.nombre,
      rol: dto.rol,
      passwordHash,
    });

    try {
      const resultado = await this.repo.crear(usuario);
      return {
        id: resultado.id,
        nombre: resultado.nombre,
        rol: resultado.rol as Rol,
        activo: true,
      };
    } catch (err) {
      // Capturar violación de UNIQUE constraint de PostgreSQL
      if ((err as { code?: string }).code === '23505') {
        throw new NombreUsuarioDuplicadoError(dto.nombre);
      }
      throw err;
    }
  }
}
