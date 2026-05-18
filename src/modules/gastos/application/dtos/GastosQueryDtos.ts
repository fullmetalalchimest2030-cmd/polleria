import { TipoSalida, MetodoPago } from '../../domain/Salida';

/** Fila que devuelve el query RF-05.3 */
export interface ResumenFilaRow {
  tipo: TipoSalida;
  metodo_pago: MetodoPago;
  cantidad: string; // COUNT(*) llega como string en pg
  total: string;    // SUM llega como string en pg
}

/** Fila que devuelve el query RF-05.4 */
export interface GananciaDiaRow {
  ganancia_bruta: string;
  gastos_operativos: string;
  ganancia_neta: string;
}
