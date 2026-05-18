import { UseCase } from '../../../../shared/application/UseCase';
import { InventarioRepository } from '../../domain/InventarioRepository';
import { ProductoNoEncontradoError } from '../../domain/errors/InventarioErrors';
import { EditarProductoDto } from '../dtos/InventarioRequestDtos';
import { EditarProductoResponseDto } from '../dtos/InventarioResponseDtos';

/**
 * RF-02.1 · Editar producto existente.
 * Solo admin (validado en el controller).
 */
export class EditarProductoUseCase
  implements UseCase<EditarProductoDto, EditarProductoResponseDto>
{
  constructor(private readonly repo: InventarioRepository) {}

  async execute(dto: EditarProductoDto): Promise<EditarProductoResponseDto> {
    // Verificar que existe
    const existente = await this.repo.obtenerProductoPorId(dto.id);
    if (!existente) {
      throw new ProductoNoEncontradoError(dto.id);
    }

    await this.repo.editarProducto(dto.id, {
      nombre: dto.nombre,
      unidad: dto.unidad,
      stockMinimo: dto.stockMinimo,
      costoUnitario: dto.costoUnitario,
    });

    return { id: dto.id, nombre: dto.nombre, updated: true };
  }
}
