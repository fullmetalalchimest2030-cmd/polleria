import { UseCase } from '../../../../shared/application/UseCase';
import { SesionCajaRepository } from '../../domain/SesionCajaRepository';
import { SesionCaja } from '../../domain/SesionCaja';
import { CajaYaAbiertaError } from '../../domain/errors/CajaErrors';
import { AbrirCajaDto } from '../dtos/CajaRequestDtos';
import { AbrirCajaResponseDto } from '../dtos/CajaResponseDtos';

/**
 * RF-03.1 · Abrir sesión de caja.
 * BACKEND-02: verifica que no exista otra caja abierta antes de insertar.
 */
export class AbrirCajaUseCase implements UseCase<AbrirCajaDto, AbrirCajaResponseDto> {
  constructor(private readonly repo: SesionCajaRepository) {}

  async execute(dto: AbrirCajaDto): Promise<AbrirCajaResponseDto> {
    // BACKEND-02: unicidad de caja abierta (RN-1)
    const sesionActiva = await this.repo.obtenerSesionAbierta();
    if (sesionActiva) {
      throw new CajaYaAbiertaError();
    }

    // Validación de dominio (422)
    if (dto.montoInicial < 0) {
      throw new Error('El monto inicial no puede ser negativo');
    }

    const sesion = SesionCaja.crear(dto.usuarioId, dto.montoInicial);
    const resultado = await this.repo.insertar(sesion);

    return {
      sesionCajaId: resultado.id,
      fechaApertura: resultado.fechaApertura.toISOString(),
      montoInicial: dto.montoInicial,
    };
  }
}
