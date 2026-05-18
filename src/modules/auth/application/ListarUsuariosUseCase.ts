import { UseCase } from '../../../shared/application/UseCase';
import { UsuarioRepository } from '../domain/UsuarioRepository';

export interface UsuarioListaDto {
  id: number;
  nombre: string;
  rol: string;
  activo: boolean;
  creadoEn: string;
}

export interface ListarUsuariosResponseDto {
  usuarios: UsuarioListaDto[];
}

/**
 * Caso de uso: listar todos los usuarios (solo admin).
 * Nunca devuelve password_hash.
 */
export class ListarUsuariosUseCase
  implements UseCase<void, ListarUsuariosResponseDto>
{
  constructor(private readonly repo: UsuarioRepository) {}

  async execute(): Promise<ListarUsuariosResponseDto> {
    const rows = await this.repo.listar();

    return {
      usuarios: rows.map((r) => ({
        id: r.id,
        nombre: r.nombre,
        rol: r.rol,
        activo: r.activo,
        creadoEn: r.creado_en.toISOString(),
      })),
    };
  }
}
