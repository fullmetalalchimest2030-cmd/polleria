import { UseCase } from '../../../../shared/application/UseCase';
import { VentaRepository } from '../../domain/VentaRepository';
import { EstadoCajaResponseDto } from '../dtos/VentasResponseDtos';

/**
 * RF-01.5 · Estado de caja para el guard del POS.
 * Siempre devuelve 200; el frontend decide si bloquear la UI.
 */
export class ObtenerEstadoCajaUseCase
  implements UseCase<void, EstadoCajaResponseDto>
{
  constructor(private readonly repo: VentaRepository) {}

  async execute(): Promise<EstadoCajaResponseDto> {
    const row = await this.repo.obtenerEstadoCaja();

    if (!row) {
      return { abierta: false, sesionCajaId: null, montoInicial: null, fechaApertura: null };
    }

    return {
      abierta: true,
      sesionCajaId: row.sesion_caja_id,
      montoInicial: parseFloat(row.monto_inicial),
      fechaApertura: row.fecha_apertura.toISOString(),
    };
  }
}
