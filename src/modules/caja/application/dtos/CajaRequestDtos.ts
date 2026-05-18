/** POST /api/caja/abrir */
export interface AbrirCajaDto {
  montoInicial: number;
  usuarioId: number;
}

/** POST /api/caja/cerrar */
export interface CerrarCajaDto {
  montoReal: number;
}

/** GET /api/caja/resumen/:sesion_id */
export interface ObtenerResumenDto {
  sesionId: number;
}
