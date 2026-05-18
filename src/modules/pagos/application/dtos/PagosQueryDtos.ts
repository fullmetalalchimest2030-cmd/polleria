import { MetodoPago } from '../../domain/MetodoPago';

/** Fila que devuelve el query RF-04.4 */
export interface ResumenPagoRow {
  metodo_pago: MetodoPago;
  cantidad_ventas: string; // COUNT(*) llega como string en pg
  total_ingresado: string; // SUM llega como string en pg
}
