import { UseCase } from '../../../../shared/application/UseCase';
import { SesionCajaRepository } from '../../domain/SesionCajaRepository';
import { CajaNoAbiertaError } from '../../domain/errors/CajaErrors';
import { CerrarCajaDto } from '../dtos/CajaRequestDtos';
import { CerrarCajaResponseDto } from '../dtos/CajaResponseDtos';

/**
 * RF-03.3 · Cerrar sesión de caja.
 * BACKEND: calcula saldo_sistema con ObtenerSaldo y luego
 * calcula diferencia = saldo_sistema - monto_real antes de persistir.
 */
export class CerrarCajaUseCase implements UseCase<CerrarCajaDto, CerrarCajaResponseDto> {
  constructor(private readonly repo: SesionCajaRepository) {}

  async execute(dto: CerrarCajaDto): Promise<CerrarCajaResponseDto> {
    // Verificar que hay caja abierta
    const sesionActiva = await this.repo.obtenerSesionAbierta();
    if (!sesionActiva) {
      throw new CajaNoAbiertaError();
    }

    // Calcular saldo del sistema (D-04: cálculo dinámico)
    const saldo = await this.repo.obtenerSaldo(sesionActiva.id);
    if (!saldo) {
      throw new CajaNoAbiertaError();
    }

    const montoCierreSistema = parseFloat(saldo.saldo_actual);
    const montoCierreReal = dto.montoReal;
    // BACKEND: calcula la diferencia (no la DB)
    const diferencia = montoCierreSistema - montoCierreReal;

    const resultado = await this.repo.cerrar(
      sesionActiva.id,
      montoCierreSistema,
      montoCierreReal,
      diferencia,
    );

    if (!resultado) {
      throw new CajaNoAbiertaError();
    }

    return {
      sesionCajaId: resultado.id,
      montoCierreSistema,
      montoCierreReal,
      diferencia: resultado.diferencia,
      tieneDiferencia: resultado.diferencia !== 0,
    };
  }
}
