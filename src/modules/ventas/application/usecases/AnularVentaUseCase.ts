import { UseCase } from '../../../../shared/application/UseCase';
import { VentaRepository } from '../../domain/VentaRepository';
import {
  VentaNoEncontradaError,
  VentaYaAnuladaError,
} from '../../domain/errors/VentasErrors';
import { AnularVentaDto } from '../dtos/VentasRequestDtos';
import { AnularVentaResponseDto } from '../dtos/VentasResponseDtos';

/**
 * RF-01.7 · Anular venta activa.
 * BACKEND-01: solo admin (validado en el controller).
 * RN-5: la anulación es irreversible; la venta queda en estado 'anulada'.
 * BACKEND-08: 3 pasos en transacción (repositorio).
 *
 * Flujo:
 *   Paso A: UPDATE ventas → estado='anulada'
 *   Paso B: UPDATE productos → devolver stock
 *   Paso C: INSERT kardex → reversa con nota
 */
export class AnularVentaUseCase
  implements UseCase<AnularVentaDto, AnularVentaResponseDto>
{
  constructor(private readonly repo: VentaRepository) {}

  async execute(dto: AnularVentaDto): Promise<AnularVentaResponseDto> {
    // Verificar que la venta existe y está activa
    const ticket = await this.repo.obtenerTicket(dto.ventaId);

    if (ticket.length === 0) {
      throw new VentaNoEncontradaError(dto.ventaId);
    }

    // RN-5: no se puede anular una venta ya anulada
    if (ticket[0].estado === 'anulada') {
      throw new VentaYaAnuladaError(dto.ventaId);
    }

    const resultado = await this.repo.anularVenta(dto.ventaId, dto.usuarioId);

    if (!resultado) {
      // El UPDATE no afectó filas: la venta no estaba activa
      throw new VentaYaAnuladaError(dto.ventaId);
    }

    return {
      ventaId: resultado.ventaId,
      estado: 'anulada',
      fechaAnulacion: resultado.fechaAnulacion.toISOString(),
      stockRevertido: true,
    };
  }
}
