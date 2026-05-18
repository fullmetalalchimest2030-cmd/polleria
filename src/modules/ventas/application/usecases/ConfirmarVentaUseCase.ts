import { UseCase } from '../../../../shared/application/UseCase';
import { VentaRepository } from '../../domain/VentaRepository';
import { Venta, ItemPedido } from '../../domain/Venta';
import {
  CajaNoAbiertaParaVentaError,
  StockInsuficienteParaVentaError,
  PlatoNoEncontradoError,
  PedidoInvalidoError,
} from '../../domain/errors/VentasErrors';
import { ConfirmarVentaDto } from '../dtos/VentasRequestDtos';
import { ConfirmarVentaResponseDto } from '../dtos/VentasResponseDtos';

/**
 * RF-01.1→01.4 · Confirmar venta completa.
 *
 * BACKEND-02: verifica caja abierta.
 * BACKEND-03: acumula venta_total y coste_total en memoria (en Venta.crear).
 * BACKEND-04: verifica stock del pedido COMPLETO antes de persistir.
 * BACKEND-08: la transacción (6 pasos) la gestiona el repositorio.
 *
 * Flujo:
 *   1. Verificar caja abierta.
 *   2. Obtener precio+costo de cada plato.
 *   3. Verificar stock de TODOS los insumos del pedido completo.
 *   4. Construir Venta (acumula totales en memoria).
 *   5. Persistir en transacción (repositorio).
 */
export class ConfirmarVentaUseCase
  implements UseCase<ConfirmarVentaDto, ConfirmarVentaResponseDto>
{
  constructor(private readonly repo: VentaRepository) {}

  async execute(dto: ConfirmarVentaDto): Promise<ConfirmarVentaResponseDto> {
    // 422: pedido vacío
    if (!dto.items || dto.items.length === 0) {
      throw new PedidoInvalidoError('El pedido debe contener al menos un ítem.');
    }

    for (const item of dto.items) {
      if (!Number.isInteger(item.cantidad) || item.cantidad <= 0) {
        throw new PedidoInvalidoError(
          `La cantidad del plato ${item.plato_id} debe ser un entero mayor a cero.`,
        );
      }
    }

    // BACKEND-02: verificar caja abierta (RN-1)
    const estadoCaja = await this.repo.obtenerEstadoCaja();
    if (!estadoCaja) {
      throw new CajaNoAbiertaParaVentaError();
    }

    // Obtener precio y costo de cada plato (en paralelo)
    const platosData = await Promise.all(
      dto.items.map((item) => this.repo.obtenerPlatoPorId(item.plato_id)),
    );

    // Verificar que todos los platos existen
    for (let i = 0; i < dto.items.length; i++) {
      if (!platosData[i]) {
        throw new PlatoNoEncontradoError(dto.items[i].plato_id);
      }
    }

    // BACKEND-04: verificar stock del pedido COMPLETO antes de confirmar.
    // Se verifica cada plato×cantidad; si algún insumo falla, se lanza error.
    const stockChecks = await Promise.all(
      dto.items.map((item) =>
        this.repo.verificarStockPlato(item.plato_id, item.cantidad),
      ),
    );

    for (let i = 0; i < stockChecks.length; i++) {
      const faltantes = stockChecks[i];
      if (faltantes.length > 0) {
        const f = faltantes[0];
        throw new StockInsuficienteParaVentaError(
          f.insumo,
          parseFloat(f.stock_actual),
          parseFloat(f.cantidad_requerida),
        );
      }
    }

    // Construir items con precio y costo (BACKEND-03: acumulación en Venta.crear)
    const items: ItemPedido[] = dto.items.map((item, i) => ({
      platoId: item.plato_id,
      cantidad: item.cantidad,
      precioUnitario: parseFloat(platosData[i]!.precio_venta),
      costoUnitarioPlato: parseFloat(platosData[i]!.costo_unitario_plato),
    }));

    const venta = Venta.crear({
      sesionCajaId: estadoCaja.sesion_caja_id,
      usuarioId: dto.usuarioId,
      metodoPago: dto.metodoPago,
      canal: dto.canal,
      items,
    });

    // Persistir en transacción (BACKEND-08)
    const resultado = await this.repo.confirmarVenta({
      sesionCajaId: venta.props.sesionCajaId,
      usuarioId: venta.props.usuarioId,
      metodoPago: venta.props.metodoPago,
      canal: venta.props.canal,
      ventaTotal: venta.ventaTotal,
      costeTotal: venta.costeTotal,
      items,
    });

    return {
      ventaId: resultado.id,
      ventaTotal: venta.ventaTotal,
      costeTotal: venta.costeTotal,
      ganancia: venta.ganancia,
      metodoPago: venta.props.metodoPago,
      fechaHora: resultado.fecha_hora.toISOString(),
    };
  }
}
