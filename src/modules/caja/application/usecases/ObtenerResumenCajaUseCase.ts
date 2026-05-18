import { UseCase } from '../../../../shared/application/UseCase';
import { SesionCajaRepository } from '../../domain/SesionCajaRepository';
import { SesionCajaNoEncontradaError } from '../../domain/errors/CajaErrors';
import { ObtenerResumenDto } from '../dtos/CajaRequestDtos';
import { ResumenCierreResponseDto } from '../dtos/CajaResponseDtos';

/**
 * RF-03.4 · Resumen completo de cierre de caja por sesión.
 */
export class ObtenerResumenCajaUseCase
  implements UseCase<ObtenerResumenDto, ResumenCierreResponseDto>
{
  constructor(private readonly repo: SesionCajaRepository) {}

  async execute(dto: ObtenerResumenDto): Promise<ResumenCierreResponseDto> {
    const row = await this.repo.obtenerResumen(dto.sesionId);
    if (!row) {
      throw new SesionCajaNoEncontradaError(dto.sesionId);
    }

    return {
      sesionId: row.id,
      fechaApertura: row.fecha_apertura.toISOString(),
      fechaCierre: row.fecha_cierre ? row.fecha_cierre.toISOString() : null,
      montoInicial: parseFloat(row.monto_inicial),
      ventasEfectivo: parseFloat(row.ventas_efectivo),
      ventasYape: parseFloat(row.ventas_yape),
      ventasTransferencia: parseFloat(row.ventas_transferencia),
      egresosEfectivo: parseFloat(row.egresos_efectivo),
      montoCierreSistema: row.monto_cierre_sistema !== null
        ? parseFloat(row.monto_cierre_sistema)
        : null,
      montoCierreReal: row.monto_cierre_real !== null
        ? parseFloat(row.monto_cierre_real)
        : null,
      diferencia: row.diferencia !== null ? parseFloat(row.diferencia) : null,
    };
  }
}
