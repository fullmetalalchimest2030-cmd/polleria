import { Pool } from 'pg';
import { PagosRepository } from '../domain/PagosRepository';
import { ResumenPagoRow } from '../application/dtos/PagosQueryDtos';

/**
 * Implementación PostgreSQL del repositorio de Pagos.
 * Query tomado de queries/pagos/pagos.queries.sql.
 */
export class PagosRepositoryPg implements PagosRepository {
  constructor(private readonly pool: Pool) {}

  // ── RF-04.4 · Resumen por método de pago ────────────────────
  async obtenerResumenPorFecha(fecha: string): Promise<ResumenPagoRow[]> {
    const sql = `
      SELECT
          metodo_pago,
          COUNT(*)         AS cantidad_ventas,
          SUM(venta_total) AS total_ingresado
      FROM ventas
      WHERE DATE(fecha_hora) = $1
        AND estado = 'activa'
      GROUP BY metodo_pago
      ORDER BY total_ingresado DESC
    `;
    const { rows } = await this.pool.query<ResumenPagoRow>(sql, [fecha]);
    return rows;
  }
}
