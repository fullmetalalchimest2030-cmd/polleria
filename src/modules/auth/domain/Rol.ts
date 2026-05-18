/**
 * Roles del sistema. Solo existen dos; no hay permisos granulares.
 * El rol viaja en el JWT — la DB no lo valida en ninguna query.
 */
export type Rol = 'admin' | 'cajero';

export const ROLES: Rol[] = ['admin', 'cajero'];

export function esRolValido(valor: unknown): valor is Rol {
  return ROLES.includes(valor as Rol);
}
