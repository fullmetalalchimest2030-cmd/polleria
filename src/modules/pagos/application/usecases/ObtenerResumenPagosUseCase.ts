import { UseCase } from '../../../../shared/application/UseCase';
import { PagosRepository } from '../../domain/PagosRepository';
import { ResumenPagosResponseDto, MetodoPagoResumenDto } from '../dtos/PagosResponseDtos';

export interface ObtenerResumenPagosDto {
  fecha: string; // YYYY-MM-DD
}

/**
 * RF-04.4 · Desglose de ingresos por método de pago.
 *
 * D-07: RF-04.1, RF-04.2 y RF-04.3 no tienen caso de uso propio
 * porque el método de pago viaja en POST /api/ventas.
 * Este use case solo agrega lo ya registrado.
 */
export class ObtenerResumenPagosUseCase
  implements UseCase<ObtenerResumenPagosDto, ResumenPagosResponseDto>
{
  constructor(private readonly repo: PagosRepository) {}

  async execute(dto: ObtenerResumenPagosDto): Promise<ResumenPagosResponseDto> {
    const rows = await this.repo.obtenerResumenPorFecha(dto.fecha);

    const metodos: MetodoPagoResumenDto[] = rows.map((row) => ({
      metodoPago: row.metodo_pago,
      cantidadVentas: parseInt(row.cantidad_ventas, 10),
      totalIngresado: parseFloat(row.total_ingresado),
    }));

    return {
      fecha: dto.fecha,
      metodos,
    };
  }
}
