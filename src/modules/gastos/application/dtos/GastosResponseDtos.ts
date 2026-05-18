import { TipoSalida, MetodoPago } from '../../domain/Salida';

/** Respuesta de POST /api/egresos  y  POST /api/gastos */
export interface SalidaResponseDto {
  id: number;
  tipo: TipoSalida;
  concepto: string;
  monto: number;
  metodoPago: MetodoPago;
  fechaHora: string;
}

/** Una fila del resumen en GET /api/gastos/resumen */
export interface ResumenFilaDto {
  tipo: TipoSalida;
  metodoPago: MetodoPago;
  cantidad: number;
  total: number;
}

/** Respuesta de GET /api/gastos/resumen */
export interface ResumenGastosResponseDto {
  desde: string;
  hasta: string;
  filas: ResumenFilaDto[];
}

/** Respuesta de GET /api/gastos/ganancia */
export interface GananciaDiaResponseDto {
  fecha: string;
  gananciaBruta: number;
  gastosOperativos: number;
  gananciaNeta: number;
}
