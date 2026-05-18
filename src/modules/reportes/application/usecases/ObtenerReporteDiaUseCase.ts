import { UseCase } from '../../../../shared/application/UseCase';
import { ReportesRepository } from '../../domain/ReportesRepository';
import { ReporteDiaDto } from '../dtos/ReportesRequestDtos';
import { ReporteDiaResponseDto } from '../dtos/ReportesResponseDtos';

/**
 * RF-06.1 · Reporte del día: ventas, costos, ganancia y desglose por método de pago.
 * Incluye ventas anuladas en el conteo pero no en los totales monetarios.
 */
export class ObtenerReporteDiaUseCase
  implements UseCase<ReporteDiaDto, ReporteDiaResponseDto>
{
  constructor(private readonly repo: ReportesRepository) {}

  async execute(dto: ReporteDiaDto): Promise<ReporteDiaResponseDto> {
    const row = await this.repo.obtenerReporteDia(dto.fecha);

    return {
      fecha: dto.fecha,
      totalVentas: parseInt(row.total_ventas, 10),
      ventasAnuladas: parseInt(row.ventas_anuladas, 10),
      ingresosBrutos: parseFloat(row.ingresos_brutos),
      costosTotales: parseFloat(row.costos_totales),
      gananciaBruta: parseFloat(row.ganancia_bruta),
      totalEfectivo: parseFloat(row.total_efectivo),
      totalYape: parseFloat(row.total_yape),
      totalTransferencia: parseFloat(row.total_transferencia),
    };
  }
}
