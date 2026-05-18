import { UseCase } from '../../../../shared/application/UseCase';
import { InventarioRepository } from '../../domain/InventarioRepository';
import { Producto } from '../../domain/Producto';
import { CrearProductoDto } from '../dtos/InventarioRequestDtos';
import { CrearProductoResponseDto } from '../dtos/InventarioResponseDtos';

/**
 * RF-02.1 · Crear producto en inventario.
 * Solo admin (validado en el controller).
 */
export class CrearProductoUseCase
  implements UseCase<CrearProductoDto, CrearProductoResponseDto>
{
  constructor(private readonly repo: InventarioRepository) {}

  async execute(dto: CrearProductoDto): Promise<CrearProductoResponseDto> {
    const producto = Producto.crear({
      nombre: dto.nombre,
      categoria: dto.categoria,
      unidad: dto.unidad,
      stockActual: dto.stockInicial,
      stockMinimo: dto.stockMinimo,
      costoUnitario: dto.costoUnitario,
    });

    const resultado = await this.repo.crearProducto(producto);

    return { id: resultado.id, nombre: producto.nombre };
  }
}
