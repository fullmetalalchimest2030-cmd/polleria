import { UseCase } from '../../../shared/application/UseCase';
import { UsuarioRepository } from '../domain/UsuarioRepository';
import {
  UsuarioNoEncontradoError,
  AutoDesactivacionError,
} from '../domain/errors/AuthErrors';

export interface DesactivarUsuarioDto {
  idObjetivo: number;
  adminId: number;
}

export interface DesactivarUsuarioResponseDto {
  id: number;
  activo: false;
}

/**
 * Caso de uso: desactivar usuario (solo admin).
 * El usuario no se borra; los registros históricos mantienen la referencia.
 *
 * Regla: el admin no puede desactivarse a sí mismo.
 */
export class DesactivarUsuarioUseCase
  implements UseCase<DesactivarUsuarioDto, DesactivarUsuarioResponseDto>
{
  constructor(private readonly repo: UsuarioRepository) {}

  async execute(dto: DesactivarUsuarioDto): Promise<DesactivarUsuarioResponseDto> {
    // 403: no puede desactivarse a sí mismo
    if (dto.idObjetivo === dto.adminId) {
      throw new AutoDesactivacionError();
    }

    // 404: verificar que el usuario existe
    const usuario = await this.repo.buscarPorId(dto.idObjetivo);
    if (!usuario) {
      throw new UsuarioNoEncontradoError(dto.idObjetivo);
    }

    const resultado = await this.repo.desactivar(dto.idObjetivo, dto.adminId);

    // Si el UPDATE no afectó filas (la condición id != adminId falló en DB)
    if (!resultado) {
      throw new AutoDesactivacionError();
    }

    return { id: resultado.id, activo: false };
  }
}
