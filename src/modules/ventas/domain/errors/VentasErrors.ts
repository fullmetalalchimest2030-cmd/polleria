import { DomainError } from '../../../../shared/domain/errors/DomainError';

/** RN-1: no se puede vender sin caja abierta (409) */
export class CajaNoAbiertaParaVentaError extends DomainError {
  constructor() {
    super('No hay ninguna sesión de caja abierta. Abre la caja antes de registrar ventas.');
  }
}

/** RN-2: stock insuficiente para cubrir el pedido completo (409) */
export class StockInsuficienteParaVentaError extends DomainError {
  constructor(insumo: string, disponible: number, requerido: number) {
    super(
      `Stock insuficiente para "${insumo}". Disponible: ${disponible}, requerido: ${requerido}.`,
    );
  }
}

/** Plato no encontrado o inactivo (422) */
export class PlatoNoEncontradoError extends DomainError {
  constructor(platoId: number) {
    super(`El plato con id ${platoId} no existe o está inactivo.`);
  }
}

/** Venta no encontrada (404) */
export class VentaNoEncontradaError extends DomainError {
  constructor(id: number) {
    super(`La venta con id ${id} no existe.`);
  }
}

/** RN-5: venta ya anulada (409) */
export class VentaYaAnuladaError extends DomainError {
  constructor(id: number) {
    super(`La venta ${id} ya está anulada. La anulación es irreversible.`);
  }
}

/** Items vacíos o cantidad inválida (422) */
export class PedidoInvalidoError extends DomainError {
  constructor(mensaje: string) {
    super(mensaje);
  }
}
