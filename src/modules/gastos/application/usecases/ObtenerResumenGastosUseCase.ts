import { UseCase } from '../../../../shared/application/UseCase';
import { SalidaRepository } from '../../domain/SalidaRepository';
import { ObtenerResumenDto } from '../dtos/GastosRequestDtos';
import { ResumenGastosResponseDto, ResumenFilaDto } from '../dtos/GastosResponseDtos';

/**
 * RF-05.3 · Resumen de egresos y gastos agrupado por tipo y método de pago.
 * Acepta rango de fechas; default hoy (lo resuelve el controller).
 */
export class ObtenerResumenGastosUseCase
  implements UseCase<ObtenerResumenDto, ResumenGastosResponseDto>
{
  constructor(private readonly repo: SalidaRepository) {}

  async execute(dto: ObtenerResumenDto): Promise<ResumenGastosResponseDto> {
    const rows = await this.repo.obtenerResumen(dto.desde, dto.hasta);

    const filas: ResumenFilaDto[] = rows.map((row) => ({
      tipo: row.tipo,
      metodoPago: row.metodo_pago,
      cantidad: parseInt(row.cantidad, 10),
      total: parseFloat(row.total),
    }));

    return {
      desde: dto.desde,
      hasta: dto.hasta,
      filas,
    };
  }
}
