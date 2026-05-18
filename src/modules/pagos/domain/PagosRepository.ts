import { ResumenPagoRow } from '../application/dtos/PagosQueryDtos';

/**
 * Contrato del repositorio de Pagos.
 * Solo lectura — D-07: no hay escritura propia en este módulo.
 */
export interface PagosRepository {
  /** RF-04.4 · Desglose de ventas activas agrupado por método de pago */
  obtenerResumenPorFecha(fecha: string): Promise<ResumenPagoRow[]>;
}
