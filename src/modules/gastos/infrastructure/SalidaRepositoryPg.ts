import { Pool } from 'pg';
import { SalidaRepository } from '../domain/SalidaRepository';
import { Salida } from '../domain/Salida';
import { ResumenFilaRow, GananciaDiaRow } from '../application/dtos/GastosQueryDtos';

/**
 * Implementación PostgreSQL del repositorio de Gastos/Egresos.
 * Queries tomados literalmente de queries/gastos/gastos.queries.sql.
 */
export class SalidaRepositoryPg implements SalidaRepository {
  constructor(private readonly pool: Pool) {}

  // ── RF-05.1 / RF-05.2 · Insertar egreso o gasto ─────────────
  async insertar(salida: Salida): Promise<{ id: number; fechaHora: Date }> {
    const sql = `
      INSERT INTO salidas_caja (sesion_caja_id, usuario_id, tipo, concepto, monto, metodo_pago)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id, fecha_hora
    `;
    const { rows } = await this.pool.query<{ id: number; fecha_hora: Date }>(sql, [
      salida.props.sesionCajaId,
      salida.props.usuarioId,
      salida.props.tipo,
      salida.props.concepto,
      salida.props.monto,
      salida.props.metodoPago,
    ]);
    return { id: rows[0].id, fechaHora: rows[0].fecha_hora };
  }

  // ── RF-05.3 · Resumen por tipo y método de pago ──────────────
  async obtenerResumen(desde: string, hasta: string): Promise<ResumenFilaRow[]> {
    const sql = `
      SELECT
          tipo,
          metodo_pago,
          COUNT(*)   AS cantidad,
          SUM(monto) AS total
      FROM salidas_caja
      WHERE DATE(fecha_hora) BETWEEN $1 AND $2
      GROUP BY tipo, metodo_pago
      ORDER BY tipo, total DESC
    `;
    const { rows } = await this.pool.query<ResumenFilaRow>(sql, [desde, hasta]);
    return rows;
  }

  // ── RF-05.4 · Ganancia neta del día ──────────────────────────
  async obtenerGananciaDia(fecha: string): Promise<GananciaDiaRow> {
    const sql = `
      SELECT
          COALESCE(SUM(v.ganancia), 0)                          AS ganancia_bruta,
          COALESCE(
              (SELECT SUM(monto) FROM salidas_caja
               WHERE tipo = 'gasto'
                 AND DATE(fecha_hora) = $1), 0)                 AS gastos_operativos,
          COALESCE(SUM(v.ganancia), 0)
          - COALESCE(
              (SELECT SUM(monto) FROM salidas_caja
               WHERE tipo = 'gasto'
                 AND DATE(fecha_hora) = $1), 0)                 AS ganancia_neta
      FROM ventas v
      WHERE DATE(v.fecha_hora) = $1
        AND v.estado = 'activa'
    `;
    const { rows } = await this.pool.query<GananciaDiaRow>(sql, [fecha]);
    // El query siempre devuelve una fila (COALESCE garantiza 0 si no hay datos)
    return rows[0];
  }
}
