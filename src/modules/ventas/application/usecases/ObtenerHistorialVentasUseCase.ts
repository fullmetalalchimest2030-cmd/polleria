import { UseCase } from '../../../../shared/application/UseCase';
import { VentaRepository } from '../../domain/VentaRepository';
import { HistorialVentasDto } from '../dtos/VentasRequestDtos';
import { HistorialVentasResponseDto, HistorialVentaDto } from '../dtos/VentasResponseDtos';
import { CanalVenta, MetodoPagoVenta, EstadoVenta } from '../../domain/Venta';

/**
 * RF-01.8 · Historial de ventas del día con filtro de estado.
 * Default: todas las ventas de hoy en orden cronológico descendente.
 */
export class ObtenerHistorialVentasUseCase
  implements UseCase<HistorialVentasDto, HistorialVentasResponseDto>
{
  constructor(private readonly repo: VentaRepository) {}

  async execute(dto: HistorialVentasDto): Promise<HistorialVentasResponseDto> {
    const rows = await this.repo.obtenerHistorial(dto.fecha, dto.estado);

    const ventas: HistorialVentaDto[] = rows.map((r) => ({
      nroVenta: r.nro_venta,
      fechaHora: r.fecha_hora.toISOString(),
      canal: r.canal as CanalVenta,
      metodoPago: r.metodo_pago as MetodoPagoVenta,
      ventaTotal: parseFloat(r.venta_total),
      ganancia: parseFloat(r.ganancia),
      estado: r.estado as EstadoVenta,
    }));

    return { ventas };
  }
}
