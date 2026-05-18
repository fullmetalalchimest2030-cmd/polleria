import { MetodoPagoVenta, CanalVenta } from '../../domain/Venta';

export interface ItemVentaDto {
  plato_id: number;
  cantidad: number;
}

/** POST /api/ventas */
export interface ConfirmarVentaDto {
  metodoPago: MetodoPagoVenta;
  canal: CanalVenta;
  items: ItemVentaDto[];
  usuarioId: number;
}

/** POST /api/ventas/:id/anular */
export interface AnularVentaDto {
  ventaId: number;
  usuarioId: number;
}

/** GET /api/ventas */
export interface HistorialVentasDto {
  fecha: string;
  estado: 'activa' | 'anulada' | 'todas';
}

/** GET /api/ventas/:id/ticket */
export interface ObtenerTicketDto {
  ventaId: number;
}
