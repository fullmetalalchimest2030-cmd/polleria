import { UseCase } from '../../../../shared/application/UseCase';
import { InventarioRepository } from '../../domain/InventarioRepository';
import { ListarProductosDto } from '../dtos/InventarioRequestDtos';
import { ListarProductosResponseDto, ProductoResponseDto } from '../dtos/InventarioResponseDtos';

/**
 * RF-02.9 · Listar inventario con semáforo de stock.
 * El estado_stock lo calcula la DB; aquí solo mapeamos.
 */
export class ListarProductosUseCase
  implements UseCase<ListarProductosDto, ListarProductosResponseDto>
{
  constructor(private readonly repo: InventarioRepository) {}

  async execute(dto: ListarProductosDto): Promise<ListarProductosResponseDto> {
    const rows = await this.repo.listarProductos(dto.categoria);

    const productos: ProductoResponseDto[] = rows.map((r) => ({
      id: r.id,
      nombre: r.nombre,
      categoria: r.categoria,
      unidad: r.unidad,
      stockActual: parseFloat(r.stock_actual),
      stockMinimo: parseFloat(r.stock_minimo),
      costoUnitario: parseFloat(r.costo_unitario),
      estadoStock: r.estado_stock,
    }));

    return { productos };
  }
}
