import bcrypt from 'bcrypt';
import { UseCase } from '../../../shared/application/UseCase';
import { UsuarioRepository } from '../domain/UsuarioRepository';
import {
  UsuarioNoEncontradoError,
  CambioPasswordNoAutorizadoError,
  PasswordDemasiadoCortaError,
} from '../domain/errors/AuthErrors';
import { Rol } from '../domain/Rol';

const BCRYPT_ROUNDS = 10;
const PASSWORD_MIN_LENGTH = 6;

export interface CambiarPasswordDto {
  idObjetivo: number;
  passwordNuevo: string;
  solicitanteId: number;
  solicitanteRol: Rol;
}

export interface CambiarPasswordResponseDto {
  mensaje: string;
}

/**
 * Caso de uso: cambiar contraseña.
 * Regla: admin puede cambiar la de cualquiera; cajero solo la propia.
 */
export class CambiarPasswordUseCase
  implements UseCase<CambiarPasswordDto, CambiarPasswordResponseDto>
{
  constructor(private readonly repo: UsuarioRepository) {}

  async execute(dto: CambiarPasswordDto): Promise<CambiarPasswordResponseDto> {
    // 403: cajero intentando cambiar la de otro
    if (dto.solicitanteRol === 'cajero' && dto.solicitanteId !== dto.idObjetivo) {
      throw new CambioPasswordNoAutorizadoError();
    }

    // 422: password muy corto
    if (!dto.passwordNuevo || dto.passwordNuevo.length < PASSWORD_MIN_LENGTH) {
      throw new PasswordDemasiadoCortaError();
    }

    // 404: verificar que el usuario existe
    const usuario = await this.repo.buscarPorId(dto.idObjetivo);
    if (!usuario) {
      throw new UsuarioNoEncontradoError(dto.idObjetivo);
    }

    const nuevoHash = await bcrypt.hash(dto.passwordNuevo, BCRYPT_ROUNDS);
    const resultado = await this.repo.cambiarPassword(dto.idObjetivo, nuevoHash);

    if (!resultado) {
      throw new UsuarioNoEncontradoError(dto.idObjetivo);
    }

    return { mensaje: 'Contraseña actualizada' };
  }
}
