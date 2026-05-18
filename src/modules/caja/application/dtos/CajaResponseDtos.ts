/** Respuesta de POST /api/caja/abrir */
export interface AbrirCajaResponseDto {
  sesionCajaId: number;
  fechaApertura: string;
  montoInicial: number;
}

/** Respuesta de GET /api/caja/saldo */
export interface SaldoCajaResponseDto {
  sesionCajaId: number;
  montoInicial: number;
  ingresosEfectivo: number;
  egresosEfectivo: number;
  saldoActual: number;
}

/** Respuesta de POST /api/caja/cerrar */
export interface CerrarCajaResponseDto {
  sesionCajaId: number;
  montoCierreSistema: number;
  montoCierreReal: number;
  diferencia: number;
  tieneDiferencia: boolean;
}

/** Respuesta de GET /api/caja/resumen/:sesion_id */
export interface ResumenCierreResponseDto {
  sesionId: number;
  fechaApertura: string;
  fechaCierre: string | null;
  montoInicial: number;
  ventasEfectivo: number;
  ventasYape: number;
  ventasTransferencia: number;
  egresosEfectivo: number;
  montoCierreSistema: number | null;
  montoCierreReal: number | null;
  diferencia: number | null;
}

/** Un ítem del historial en GET /api/caja/historial */
export interface HistorialSesionResponseDto {
  id: number;
  fechaApertura: string;
  fechaCierre: string | null;
  montoInicial: number;
  montoCierreSistema: number | null;
  montoCierreReal: number | null;
  diferencia: number | null;
  estado: 'abierta' | 'cerrada';
}

export interface HistorialCajaResponseDto {
  sesiones: HistorialSesionResponseDto[];
}
