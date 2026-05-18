import { DomainError } from '../../../../shared/domain/errors/DomainError';

export class ProductoNoEncontradoError extends DomainError {
  constructor(id: number) {
    super(`El producto con id ${id} no existe.`);
  }
}

/** Stock insuficiente para conversión o venta (409) */
export class StockInsuficienteError extends DomainError {
  constructor(mensaje?: string) {
    super(mensaje ?? 'Stock insuficiente para realizar la operación.');
  }
}

/** Cantidad inválida (422) */
export class CantidadInvalidaError extends DomainError {
  constructor() {
    super('La cantidad debe ser mayor a cero.');
  }
}

/** Gaseosa sin fecha de vencimiento (422) — RN-8 */
export class FechaVencimientoRequeridaError extends DomainError {
  constructor() {
    super('Las gaseosas requieren fecha de vencimiento al registrar una compra.');
  }
}

/** Intento de compra sin caja abierta (409) */
export class CajaRequeridaParaCompraError extends DomainError {
  constructor() {
    super('No hay ninguna sesión de caja abierta. Abre la caja antes de registrar compras.');
  }
}

/** Merma mayor al stock disponible (409) */
export class MermaSuperaStockError extends DomainError {
  constructor(stockActual: number, cantidadSolicitada: number) {
    super(
      `La cantidad de merma (${cantidadSolicitada}) supera el stock actual (${stockActual}).`,
    );
  }
}
