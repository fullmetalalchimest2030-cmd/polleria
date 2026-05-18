import { UseCase } from '../../../../shared/application/UseCase';
import { InventarioRepository } from '../../domain/InventarioRepository';
import {
  ProductoNoEncontradoError,
  MermaSuperaStockError,
  CantidadInvalidaError,
} from '../../domain/errors/InventarioErrors';
import { RegistrarMermaDto } from '../dtos/InventarioRequestDtos';
import { MermaResponseDto } from '../dtos/InventarioResponseDtos';

/**
 * RF-02.6 · Registrar merma de inventario.
 * BACKEND-01: solo admin (validado en el controller).
 * BACKEND-08: 3 pasos en transacción.
 * D-09: el costo de la merma lo calcula la DB en el INSERT.
 *
 * Flujo:
 *   Paso A: INSERT mermas (costo_perdida = cantidad × costo_unitario, calculado en DB)
 *   Paso B: UPDATE stock_actual - cantidad
 *   Paso C: INSERT kardex tipo='merma'
 */
export class RegistrarMermaUseCase
  implements UseCase<RegistrarMermaDto, MermaResponseDto>
{
  constructor(private readonly repo: InventarioRepository) {}

  async execute(dto: RegistrarMermaDto): Promise<MermaResponseDto> {
    // 422: cantidad inválida
    if (dto.cantidad <= 0) {
      throw new CantidadInvalidaError();
    }

    // Verificar que el producto existe y tiene stock suficiente
    const producto = await this.repo.obtenerProductoPorId(dto.productoId);
    if (!producto) {
      throw new ProductoNoEncontradoError(dto.productoId);
    }

    const stockActual = parseFloat(producto.stock_actual);
    if (dto.cantidad > stockActual) {
      throw new MermaSuperaStockError(stockActual, dto.cantidad);
    }

    const resultado = await this.repo.registrarMerma({
      productoId: dto.productoId,
      cantidad: dto.cantidad,
      motivo: dto.motivo,
      usuarioId: dto.usuarioId,
    });

    return {
      mermaId: resultado.mermaId,
      costoPerdida: resultado.costoPerdida,
      stockNuevo: resultado.stockNuevo,
    };
  }
}
