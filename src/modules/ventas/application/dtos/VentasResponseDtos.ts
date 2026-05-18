import { MetodoPagoVenta, CanalVenta, EstadoVenta } from '../../domain/Venta';

/** Respuesta de GET /api/caja/estado */
export interface EstadoCajaResponseDto {
  abierta: boolean;
  sesionCajaId: number | null;
  montoInicial: number | null;
  fechaApertura: string | null;
}

/** Un plato del menú en GET /api/platos */
export interface PlatoMenuDto {
  platoId: number;
  nombre: string;
  precioVenta: number;
  costoUnitarioPlato: number;
  margen: number;
}

export interface MenuResponseDto {
  platos: PlatoMenuDto[];
}

/** Respuesta de POST /api/ventas */
export interface ConfirmarVentaResponseDto {
  ventaId: number;
  ventaTotal: number;
  costeTotal: number;
  ganancia: number;
  metodoPago: MetodoPagoVenta;
  fechaHora: string;
}

/** Un ítem del ticket */
export interface TicketItemDto {
  plato: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

/** Respuesta de GET /api/ventas/:id/ticket */
export interface TicketResponseDto {
  nroVenta: number;
  fechaHora: string;
  canal: CanalVenta;
  metodoPago: MetodoPagoVenta;
  ventaTotal: number;
  estado: EstadoVenta;
  items: TicketItemDto[];
}

/** Respuesta de POST /api/ventas/:id/anular */
export interface AnularVentaResponseDto {
  ventaId: number;
  estado: 'anulada';
  fechaAnulacion: string;
  stockRevertido: true;
}

/** Un ítem del historial */
export interface HistorialVentaDto {
  nroVenta: number;
  fechaHora: string;
  canal: CanalVenta;
  metodoPago: MetodoPagoVenta;
  ventaTotal: number;
  ganancia: number;
  estado: EstadoVenta;
}

/** Respuesta de GET /api/ventas */
export interface HistorialVentasResponseDto {
  ventas: HistorialVentaDto[];
}
