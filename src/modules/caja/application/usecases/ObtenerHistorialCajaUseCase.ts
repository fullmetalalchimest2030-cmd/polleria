import { UseCase } from '../../../../shared/application/UseCase';
import { SesionCajaRepository } from '../../domain/SesionCajaRepository';
import { HistorialCajaResponseDto, HistorialSesionResponseDto } from '../dtos/CajaResponseDtos';

/**
 * RF-03.5 · Historial de sesiones de caja.
 * Solo accesible para rol='admin' (validado en el controller).
 */
export class ObtenerHistorialCajaUseCase
  implements UseCase<void, HistorialCajaResponseDto>
{
  constructor(private readonly repo: SesionCajaRepository) {}

  async execute(): Promise<HistorialCajaResponseDto> {
    const rows = await this.repo.obtenerHistorial();

    const sesiones: HistorialSesionResponseDto[] = rows.map((row) => ({
      id: row.id,
      fechaApertura: row.fecha_apertura.toISOString(),
      fechaCierre: row.fecha_cierre ? row.fecha_cierre.toISOString() : null,
      montoInicial: parseFloat(row.monto_inicial),
      montoCierreSistema: row.monto_cierre_sistema !== null
        ? parseFloat(row.monto_cierre_sistema)
        : null,
      montoCierreReal: row.monto_cierre_real !== null
        ? parseFloat(row.monto_cierre_real)
        : null,
      diferencia: row.diferencia !== null ? parseFloat(row.diferencia) : null,
      estado: row.estado,
    }));

    return { sesiones };
  }
}
