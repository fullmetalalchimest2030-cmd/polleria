import { UseCase } from '../../../../shared/application/UseCase';
import { InventarioRepository } from '../../domain/InventarioRepository';
import { ProductoNoEncontradoError } from '../../domain/errors/InventarioErrors';
import { ObtenerKardexDto } from '../dtos/InventarioRequestDtos';
import { KardexResponseDto, KardexMovimientoDto } from '../dtos/InventarioResponseDtos';

/**
 * RF-02.7 · Kardex de movimientos de un producto.
 * Solo lectura. Default: últimos 7 días (resuelto en el controller).
 */
export class ObtenerKardexUseCase
  implements UseCase<ObtenerKardexDto, KardexResponseDto>
{
  constructor(private readonly repo: InventarioRepository) {}

  async execute(dto: ObtenerKardexDto): Promise<KardexResponseDto> {
    // Verificar que el producto existe
    const producto = await this.repo.obtenerProductoPorId(dto.productoId);
    if (!producto) {
      throw new ProductoNoEncontradoError(dto.productoId);
    }

    const rows = await this.repo.obtenerKardex(dto.productoId, dto.desde, dto.hasta);

    const movimientos: KardexMovimientoDto[] = rows.map((r) => ({
      fechaHora: r.fecha_hora.toISOString(),
      tipo: r.tipo,
      cantidad: parseFloat(r.cantidad),
      saldoResultante: parseFloat(r.saldo_resultante),
      referenciaTipo: r.referencia_tipo,
      referenciaId: r.referencia_id,
      notas: r.notas,
    }));

    return { productoId: dto.productoId, movimientos };
  }
}
