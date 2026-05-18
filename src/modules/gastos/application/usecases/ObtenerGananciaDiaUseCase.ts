import { UseCase } from '../../../../shared/application/UseCase';
import { SalidaRepository } from '../../domain/SalidaRepository';
import { ObtenerGananciaDto } from '../dtos/GastosRequestDtos';
import { GananciaDiaResponseDto } from '../dtos/GastosResponseDtos';

/**
 * RF-05.4 · Ganancia neta del día.
 * ganancia_bruta    = SUM(ventas.ganancia) donde estado='activa'
 * gastos_operativos = SUM(salidas_caja.monto) donde tipo='gasto'
 * ganancia_neta     = ganancia_bruta - gastos_operativos
 *
 * RN-6: los egresos (compras) NO se deducen aquí porque ya están
 * capturados en el costo unitario de los insumos vendidos.
 */
export class ObtenerGananciaDiaUseCase
  implements UseCase<ObtenerGananciaDto, GananciaDiaResponseDto>
{
  constructor(private readonly repo: SalidaRepository) {}

  async execute(dto: ObtenerGananciaDto): Promise<GananciaDiaResponseDto> {
    const row = await this.repo.obtenerGananciaDia(dto.fecha);

    return {
      fecha: dto.fecha,
      gananciaBruta: parseFloat(row.ganancia_bruta),
      gastosOperativos: parseFloat(row.gastos_operativos),
      gananciaNeta: parseFloat(row.ganancia_neta),
    };
  }
}
