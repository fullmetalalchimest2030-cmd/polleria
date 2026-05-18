import {
  PlatoMenuRow,
  StockInsuficienteRow,
  VentaCabeceraPersistidaRow,
  TicketRow,
  HistorialVentaRow,
  EstadoCajaRow,
} from '../application/dtos/VentasQueryDtos';
import { ItemPedido } from './Venta';

/**
 * Contrato del repositorio de Ventas.
 */
export interface VentaRepository {
  // ── Guard del POS ────────────────────────────────────────────
  /** RF-01.5 · Estado de caja para bloquear/habilitar el POS */
  obtenerEstadoCaja(): Promise<EstadoCajaRow | null>;

  // ── Menú ─────────────────────────────────────────────────────
  /** RF-01.1+01.2 · Platos activos con precio, costo y margen */
  obtenerMenu(): Promise<PlatoMenuRow[]>;

  /** RF-01.1+01.2 · Precio y costo de un plato específico */
  obtenerPlatoPorId(platoId: number): Promise<PlatoMenuRow | null>;

  // ── Verificación de stock (BACKEND-04) ───────────────────────
  /**
   * Devuelve los insumos con stock insuficiente para un plato+cantidad.
   * Sin filas = stock OK.
   */
  verificarStockPlato(platoId: number, cantidad: number): Promise<StockInsuficienteRow[]>;

  // ── Confirmar venta (BACKEND-08, 6 pasos en transacción) ─────
  confirmarVenta(params: {
    sesionCajaId: number;
    usuarioId: number;
    metodoPago: string;
    canal: string;
    ventaTotal: number;
    costeTotal: number;
    items: ItemPedido[];
  }): Promise<VentaCabeceraPersistidaRow>;

  // ── Ticket ───────────────────────────────────────────────────
  /** RF-01.6 · Datos estructurados del ticket */
  obtenerTicket(ventaId: number): Promise<TicketRow[]>;

  // ── Anulación (BACKEND-08, 3 pasos en transacción) ───────────
  /** RF-01.7 · Anular venta activa y revertir stock */
  anularVenta(ventaId: number, usuarioId: number): Promise<{
    ventaId: number;
    fechaAnulacion: Date;
  } | null>;

  // ── Historial ────────────────────────────────────────────────
  /** RF-01.8 · Ventas del día con filtro de estado */
  obtenerHistorial(fecha: string, estado: string): Promise<HistorialVentaRow[]>;
}
