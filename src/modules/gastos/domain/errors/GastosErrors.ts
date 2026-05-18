import { DomainError } from '../../../../shared/domain/errors/DomainError';

/** Intento de registrar un egreso/gasto sin caja abierta */
export class CajaRequeridaError extends DomainError {
  constructor() {
    super('No hay ninguna sesión de caja abierta. Abre la caja antes de registrar egresos o gastos.');
  }
}

/** Monto inválido (422) */
export class MontoInvalidoError extends DomainError {
  constructor() {
    super('El monto debe ser mayor a cero.');
  }
}

/** Concepto vacío (422) */
export class ConceptoVacioError extends DomainError {
  constructor() {
    super('El concepto no puede estar vacío.');
  }
}
