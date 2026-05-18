import { UseCase } from '../../../../shared/application/UseCase';
import { VentaRepository } from '../../domain/VentaRepository';
import { VentaNoEncontradaError } from '../../domain/errors/VentasErrors';
import { ObtenerTicketDto } from '../dtos/VentasRequestDtos';
import { TicketResponseDto, TicketItemDto } from '../dtos/VentasResponseDtos';
import { CanalVenta, MetodoPagoVenta, EstadoVenta } from '../../domain/Venta';

/**
 * RF-01.6 · Datos estructurados del ticket.
 * BACKEND-05: el backend genera PDF/imagen a partir de este JSON.
 * La DB solo entrega el JSON; no formatea ni genera archivos.
 */
export class ObtenerTicketUseCase
  implements UseCase<ObtenerTicketDto, TicketResponseDto>
{
  constructor(private readonly repo: VentaRepository) {}

  async execute(dto: ObtenerTicketDto): Promise<TicketResponseDto> {
    const rows = await this.repo.obtenerTicket(dto.ventaId);

    if (rows.length === 0) {
      throw new VentaNoEncontradaError(dto.ventaId);
    }

    // La cabecera es igual en todas las filas; tomamos la primera
    const cabecera = rows[0];

    const items: TicketItemDto[] = rows.map((r) => ({
      plato: r.plato,
      cantidad: parseInt(r.cantidad, 10),
      precioUnitario: parseFloat(r.precio_unitario),
      subtotal: parseFloat(r.subtotal),
    }));

    return {
      nroVenta: cabecera.nro_venta,
      fechaHora: cabecera.fecha_hora.toISOString(),
      canal: cabecera.canal as CanalVenta,
      metodoPago: cabecera.metodo_pago as MetodoPagoVenta,
      ventaTotal: parseFloat(cabecera.venta_total),
      estado: cabecera.estado as EstadoVenta,
      items,
    };
  }
}
