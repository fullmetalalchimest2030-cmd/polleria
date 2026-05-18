import { UseCase } from '../../../../shared/application/UseCase';
import { SesionCajaRepository } from '../../domain/SesionCajaRepository';
import { CajaNoAbiertaError } from '../../domain/errors/CajaErrors';
import { SaldoCajaResponseDto } from '../dtos/CajaResponseDtos';

/**
 * RF-03.2 · Saldo actual de caja en tiempo real.
 * RN-3: solo efectivo afecta el saldo físico.
 * D-04: el saldo se calcula dinámicamente, no se persiste.
 */
export class ObtenerSaldoCajaUseCase implements UseCase<void, SaldoCajaResponseDto> {
  constructor(private readonly repo: SesionCajaRepository) {}

  async execute(): Promise<SaldoCajaResponseDto> {
    const sesionActiva = await this.repo.obtenerSesionAbierta();
    if (!sesionActiva) {
      throw new CajaNoAbiertaError();
    }

    const saldo = await this.repo.obtenerSaldo(sesionActiva.id);
    if (!saldo) {
      throw new CajaNoAbiertaError();
    }

    return {
      sesionCajaId: sesionActiva.id,
      montoInicial: parseFloat(saldo.monto_inicial),
      ingresosEfectivo: parseFloat(saldo.ingresos_efectivo),
      egresosEfectivo: parseFloat(saldo.egresos_efectivo),
      saldoActual: parseFloat(saldo.saldo_actual),
    };
  }
}
