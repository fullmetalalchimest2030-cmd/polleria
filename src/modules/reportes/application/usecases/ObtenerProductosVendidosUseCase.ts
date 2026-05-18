import { UseCase } from '../../../../shared/application/UseCase';
import { ReportesRepository } from '../../domain/ReportesRepository';
import { ProductosVendidosDto } from '../dtos/ReportesRequestDtos';
import { ProductosVendidosResponseDto, ProductoVendidoDto } from '../dtos/ReportesResponseDtos';

/**
 * RF-06.2 · Ranking de platos vendidos del día con ingreso y costo.
 */
export class ObtenerProductosVendidosUseCase
  implements UseCase<ProductosVendidosDto, ProductosVendidosResponseDto>
{
  constructor(private readonly repo: ReportesRepository) {}

  async execute(dto: ProductosVendidosDto): Promise<ProductosVendidosResponseDto> {
    const rows = await this.repo.obtenerProductosVendidos(dto.fecha);

    const ranking: ProductoVendidoDto[] = rows.map((r) => ({
      plato: r.plato,
      cantidadVendida: parseInt(r.cantidad_vendida, 10),
      ingresoGenerado: parseFloat(r.ingreso_generado),
      costoTotal: parseFloat(r.costo_total),
    }));

    return { fecha: dto.fecha, ranking };
  }
}
