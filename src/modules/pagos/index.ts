// Pagos module — public API
export { buildPagosRouter } from './infrastructure/PagosRouter';
export { pagoAfectaCaja, METODOS_PAGO } from './domain/MetodoPago';
export type { MetodoPago } from './domain/MetodoPago';
export type { PagosRepository } from './domain/PagosRepository';
