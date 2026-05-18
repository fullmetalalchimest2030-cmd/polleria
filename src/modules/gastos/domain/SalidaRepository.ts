import { Salida } from './Salida';
import { ResumenFilaRow, GananciaDiaRow } from '../application/dtos/GastosQueryDtos';

/**
 * Contrato del repositorio de Gastos/Egresos.
 */
export interface SalidaRepository {
  /** Persiste una salida y devuelve el id asignado + fecha_hora */
  insertar(salida: Salida): Promise<{ id: number; fechaHora: Date }>;

  /** RF-05.3 · Resumen agrupado por tipo y método de pago */
  obtenerResumen(desde: string, hasta: string): Promise<ResumenFilaRow[]>;

  /** RF-05.4 · Ganancia neta del día */
  obtenerGananciaDia(fecha: string): Promise<GananciaDiaRow>;
}
