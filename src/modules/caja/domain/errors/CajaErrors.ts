import { DomainError } from '../../../../shared/domain/errors/DomainError';

/** RN-1: ya existe una sesión de caja abierta */
export class CajaYaAbiertaError extends DomainError {
  constructor() {
    super('Ya existe una sesión de caja abierta. Ciérrala antes de abrir una nueva.');
  }
}

/** Intento de operar sin caja abierta */
export class CajaNoAbiertaError extends DomainError {
  constructor() {
    super('No hay ninguna sesión de caja abierta.');
  }
}

/** Sesión no encontrada por ID */
export class SesionCajaNoEncontradaError extends DomainError {
  constructor(id: number) {
    super(`La sesión de caja con id ${id} no existe.`);
  }
}
