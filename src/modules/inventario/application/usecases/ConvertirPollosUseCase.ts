import { UseCase } from '../../../../shared/application/UseCase';
import { InventarioRepository } from '../../domain/InventarioRepository';
import { StockInsuficienteError, CantidadInvalidaError } from '../../domain/errors/InventarioErrors';
import { ConvertirPollosDto } from '../dtos/InventarioRequestDtos';
import { ConversionResponseDto } from '../dtos/InventarioResponseDtos';

/** RN-4: proporción fija, no configurable en DB */
const PRESAS_POR_POLLO = 8;

/**
 * RF-02.2 · Convertir pollos enteros a presas.
 * RN-4: 1 pollo = 8 presas (constante de negocio en backend).
 * BACKEND-08: todo en una transacción (delegado al repositorio).
 *
 * Flujo:
 *   Paso A: UPDATE stock pollos - cantidad
 *   Paso B: UPDATE stock presas + (cantidad × 8)
 *   Paso C: INSERT kardex salida pollos
 *   Paso D: INSERT kardex entrada presas
 */
export class ConvertirPollosUseCase
  implements UseCase<ConvertirPollosDto, ConversionResponseDto>
{
  constructor(private readonly repo: InventarioRepository) {}

  async execute(dto: ConvertirPollosDto): Promise<ConversionResponseDto> {
    // 422: cantidad inválida
    if (!Number.isInteger(dto.cantidadPollos) || dto.cantidadPollos <= 0) {
      throw new CantidadInvalidaError();
    }

    // Verificar stock de pollos antes de ejecutar la transacción
    const pollos = await this.repo.obtenerProductoPorId(0); // placeholder; el repo busca por categoría
    // La verificación real de stock la hace el repositorio dentro de la transacción
    // y lanza StockInsuficienteError si no alcanza.

    const resultado = await this.repo.convertirPollosAPresas(dto.cantidadPollos);

    return {
      pollosDescontados: resultado.pollosDescontados,
      presasGeneradas: resultado.presasGeneradas,
      stockPollosRestante: resultado.stockPollosRestante,
      stockPresasActual: resultado.stockPresasActual,
    };
  }
}

export { PRESAS_POR_POLLO };
