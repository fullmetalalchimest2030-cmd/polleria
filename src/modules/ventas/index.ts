// Ventas module — public API
export { buildVentasRouters } from './infrastructure/VentasRouter';
export { Venta } from './domain/Venta';
export type { VentaRepository } from './domain/VentaRepository';
export type { MetodoPagoVenta, CanalVenta, EstadoVenta, ItemPedido } from './domain/Venta';
