import { Usuario } from './Usuario';

export interface UsuarioLoginRow {
  id: number;
  nombre: string;
  rol: string;
  password_hash: string | null;
}

export interface UsuarioListaRow {
  id: number;
  nombre: string;
  rol: string;
  activo: boolean;
  creado_en: Date;
}

export interface UsuarioIdRow {
  id: number;
  nombre: string;
  rol: string;
  activo: boolean;
}

export interface UsuarioCreadoRow {
  id: number;
  nombre: string;
  rol: string;
  activo: boolean;
  creado_en: Date;
}

/**
 * Contrato del repositorio de Usuarios.
 */
export interface UsuarioRepository {
  /** AUTH-Q1 · Buscar usuario activo por nombre (para login) */
  buscarPorNombre(nombre: string): Promise<UsuarioLoginRow | null>;

  /** AUTH-Q6 · Buscar usuario por id (para validaciones) */
  buscarPorId(id: number): Promise<UsuarioIdRow | null>;

  /** AUTH-Q2 · Crear usuario (hash ya calculado por el use case) */
  crear(usuario: Usuario): Promise<UsuarioCreadoRow>;

  /** AUTH-Q3 · Listar todos los usuarios (sin password_hash) */
  listar(): Promise<UsuarioListaRow[]>;

  /** AUTH-Q4 · Desactivar usuario (backend verifica que id != adminId) */
  desactivar(id: number, adminId: number): Promise<{ id: number; activo: boolean } | null>;

  /** AUTH-Q5 · Cambiar contraseña (hash ya calculado por el use case) */
  cambiarPassword(id: number, nuevoHash: string): Promise<{ id: number } | null>;
}
