import { MetodoPago } from '../../domain/Salida';

/** POST /api/egresos  y  POST /api/gastos */
export interface RegistrarSalidaDto {
  concepto: string;
  monto: number;
  metodoPago: MetodoPago;
  usuarioId: number;
  sesionCajaId: number;
}

/** GET /api/gastos/resumen */
export interface ObtenerResumenDto {
  desde: string; // YYYY-MM-DD
  hasta: string; // YYYY-MM-DD
}

/** GET /api/gastos/ganancia */
export interface ObtenerGananciaDto {
  fecha: string; // YYYY-MM-DD
}
