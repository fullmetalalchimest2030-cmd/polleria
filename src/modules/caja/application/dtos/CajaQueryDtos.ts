/**
 * Tipos que mapean exactamente las filas que devuelve la DB.
 * Los usa el repositorio para tipar los resultados de los queries.
 */

export interface SaldoActualRow {
  monto_inicial: string;
  ingresos_efectivo: string;
  egresos_efectivo: string;
  saldo_actual: string;
}

export interface ResumenCierreRow {
  id: number;
  fecha_apertura: Date;
  fecha_cierre: Date | null;
  monto_inicial: string;
  ventas_efectivo: string;
  ventas_yape: string;
  ventas_transferencia: string;
  egresos_efectivo: string;
  monto_cierre_sistema: string | null;
  monto_cierre_real: string | null;
  diferencia: string | null;
}

export interface HistorialSesionRow {
  id: number;
  fecha_apertura: Date;
  fecha_cierre: Date | null;
  monto_inicial: string;
  monto_cierre_sistema: string | null;
  monto_cierre_real: string | null;
  diferencia: string | null;
  estado: 'abierta' | 'cerrada';
}
