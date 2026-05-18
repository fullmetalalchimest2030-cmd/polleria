import { Rol } from './Rol';

export interface UsuarioProps {
  nombre: string;
  rol: Rol;
  passwordHash?: string;
  activo: boolean;
  creadoEn?: Date;
}

/**
 * Entidad Usuario del módulo Auth.
 * Encapsula las reglas de creación y validación de credenciales.
 */
export class Usuario {
  private constructor(
    readonly id: number | null,
    readonly props: UsuarioProps,
  ) {}

  static crear(params: { nombre: string; rol: Rol; passwordHash: string }): Usuario {
    if (!params.nombre || params.nombre.trim().length === 0) {
      throw new Error('El nombre de usuario no puede estar vacío');
    }
    return new Usuario(null, {
      nombre: params.nombre.trim(),
      rol: params.rol,
      passwordHash: params.passwordHash,
      activo: true,
    });
  }

  static reconstituir(id: number, props: UsuarioProps): Usuario {
    return new Usuario(id, props);
  }

  get nombre(): string { return this.props.nombre; }
  get rol(): Rol { return this.props.rol; }
  get activo(): boolean { return this.props.activo; }
  get esAdmin(): boolean { return this.props.rol === 'admin'; }
}
