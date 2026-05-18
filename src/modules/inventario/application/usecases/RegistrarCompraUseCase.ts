import { UseCase } from '../../../../shared/application/UseCase';
import { InventarioRepository } from '../../domain/InventarioRepository';
import {
  ProductoNoEncontradoError,
  CajaRequeridaParaCompraError,
  FechaVencimientoRequeridaError,
} from '../../domain/errors/InventarioErrors';
import { RegistrarCompraDto } from '../dtos/InventarioRequestDtos';
import { CompraResponseDto } from '../dtos/InventarioResponseDtos';

/**
 * RF-02.5 · Registrar compra de insumo.
 * BACKEND-08: 3 pasos en transacción (+ paso extra para gaseosas).
 *
 * Flujo:
 *   Paso A: UPDATE stock_actual + cantidad
 *   Paso B: INSERT kardex tipo='entrada'
 *   Paso C: INSERT salidas_caja tipo='egreso'
 *   Paso D (solo gaseosas): INSERT lotes_gaseosa con fecha_vencimiento
 */
export class RegistrarCompraUseCase
  implements UseCase<RegistrarCompraDto, CompraResponseDto>
{
  constructor(private readonly repo: InventarioRepository) {}

  async execute(dto: RegistrarCompraDto): Promise<CompraResponseDto> {
    // 409: caja no abierta
    if (!dto.sesionCajaId || dto.sesionCajaId <= 0) {
      throw new CajaRequeridaParaCompraError();
    }

    // Verificar que el producto existe y obtener su categoría
    const producto = await this.repo.obtenerProductoPorId(dto.productoId);
    if (!producto) {
      throw new ProductoNoEncontradoError(dto.productoId);
    }

    // RN-8: gaseosas requieren fecha de vencimiento (422)
    if (producto.categoria === 'gaseosa' && !dto.fechaVencimiento) {
      throw new FechaVencimientoRequeridaError();
    }

    const resultado = await this.repo.registrarCompra({
      productoId: dto.productoId,
      cantidad: dto.cantidad,
      sesionCajaId: dto.sesionCajaId,
      usuarioId: dto.usuarioId,
      montoTotal: dto.montoTotal,
      metodoPago: dto.metodoPago,
      concepto: dto.concepto,
      fechaVencimiento: dto.fechaVencimiento,
    });

    return {
      stockNuevo: resultado.stockNuevo,
      egresoId: resultado.egresoId,
      loteId: resultado.loteId,
    };
  }
}
