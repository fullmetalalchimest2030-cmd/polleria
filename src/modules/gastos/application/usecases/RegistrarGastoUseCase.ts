import { UseCase } from '../../../../shared/application/UseCase';
import { SalidaRepository } from '../../domain/SalidaRepository';
import { Salida } from '../../domain/Salida';
import { CajaRequeridaError, MontoInvalidoError, ConceptoVacioError } from '../../domain/errors/GastosErrors';
import { RegistrarSalidaDto } from '../dtos/GastosRequestDtos';
import { SalidaResponseDto } from '../dtos/GastosResponseDtos';

/**
 * RF-05.2 · Registrar gasto operativo (gas, servilletas, bolsas…).
 * RN-6: tipo='gasto' → SÍ reduce la ganancia neta.
 * El backend verifica caja abierta antes de insertar.
 */
export class RegistrarGastoUseCase implements UseCase<RegistrarSalidaDto, SalidaResponseDto> {
  constructor(private readonly repo: SalidaRepository) {}

  async execute(dto: RegistrarSalidaDto): Promise<SalidaResponseDto> {
    // Verificar caja abierta
    if (!dto.sesionCajaId || dto.sesionCajaId <= 0) {
      throw new CajaRequeridaError();
    }

    // Validaciones 422
    if (!dto.concepto || dto.concepto.trim().length === 0) {
      throw new ConceptoVacioError();
    }
    if (dto.monto <= 0) {
      throw new MontoInvalidoError();
    }

    const salida = Salida.crear({
      sesionCajaId: dto.sesionCajaId,
      usuarioId: dto.usuarioId,
      tipo: 'gasto',
      concepto: dto.concepto.trim(),
      monto: dto.monto,
      metodoPago: dto.metodoPago,
    });

    const resultado = await this.repo.insertar(salida);

    return {
      id: resultado.id,
      tipo: 'gasto',
      concepto: salida.props.concepto,
      monto: salida.props.monto,
      metodoPago: salida.props.metodoPago,
      fechaHora: resultado.fechaHora.toISOString(),
    };
  }
}
