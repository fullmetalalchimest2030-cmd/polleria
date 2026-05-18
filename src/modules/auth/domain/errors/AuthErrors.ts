import { DomainError } from '../../../../shared/domain/errors/DomainError';

/** 401: nombre no existe o password incorrecto (mensaje genérico para evitar enumeración) */
export class CredencialesInvalidasError extends DomainError {
  constructor() {
    super('Credenciales incorrectas');
  }
}

/** 403: usuario existe pero está desactivado */
export class UsuarioInactivoError extends DomainError {
  constructor() {
    super('Usuario inactivo. Contacta al administrador.');
  }
}

/** 404: usuario no encontrado por id */
export class UsuarioNoEncontradoError extends DomainError {
  constructor(id: number) {
    super(`El usuario con id ${id} no existe.`);
  }
}

/** 409: ya existe un usuario con ese nombre */
export class NombreUsuarioDuplicadoError extends DomainError {
  constructor(nombre: string) {
    super(`Ya existe un usuario con el nombre "${nombre}".`);
  }
}

/** 403: admin intentó desactivarse a sí mismo */
export class AutoDesactivacionError extends DomainError {
  constructor() {
    super('No puedes desactivar tu propio usuario.');
  }
}

/** 403: cajero intentó cambiar la contraseña de otro usuario */
export class CambioPasswordNoAutorizadoError extends DomainError {
  constructor() {
    super('Solo puedes cambiar tu propia contraseña.');
  }
}

/** 422: contraseña demasiado corta */
export class PasswordDemasiadoCortaError extends DomainError {
  constructor() {
    super('La contraseña debe tener al menos 6 caracteres.');
  }
}
