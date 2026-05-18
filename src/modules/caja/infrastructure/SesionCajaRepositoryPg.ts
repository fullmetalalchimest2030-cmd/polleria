import { Pool } from 'pg';
import { SesionCajaRepository } from '../domain/SesionCajaRepository';
import { SesionCaja } from '../domain/SesionCaja';
import {
  SaldoActualRow,
  ResumenCierreRow,
  HistorialSesionRow,
} from '../application/dtos/CajaQueryDtos';

/**
 * Implementación PostgreSQL del repositorio de Caja.
 * Los queries están tomados literalmente de queries/caja/caja.queries.sql.
 */
export class SesionCajaRepositoryPg implements SesionCajaRepository {
  constructor(private readonly pool: Pool) {}

  // ── RF-03.1 · Insertar nueva sesión ─────────────────────────
  async insertar(sesion: SesionCaja): Promise<{ id: number; fechaApertura: Date }> {
    const sql = `
      INSERT INTO sesiones_caja (usuario_id, monto_inicial, estado)
      VALUES ($1, $2, 'abierta')
      RETURNING id, fecha_apertura
    `;
    const { rows } = await this.pool.query<{ id: number; fecha_apertura: Date }>(
      sql,
      [sesion.usuarioId, sesion.montoInicial],
    );
    return { id: rows[0].id, fechaApertura: rows[0].fecha_apertura };
  }

  // ── BACKEND-02 · Verificar si hay sesión abierta ─────────────
  async obtenerSesionAbierta(): Promise<{ id: number } | null> {
    const sql = `
      SELECT id FROM sesiones_caja WHERE estado = 'abierta' LIMIT 1
    `;
    const { rows } = await this.pool.query<{ id: number }>(sql);
    return rows.length > 0 ? { id: rows[0].id } : null;
  }

  // ── RF-03.2 · Saldo actual en tiempo real (RN-3) ─────────────
  async obtenerSaldo(sesionId: number): Promise<SaldoActualRow | null> {
    const sql = `
      SELECT
          sc.monto_inicial,
          COALESCE(ing.total_efectivo, 0)                AS ingresos_efectivo,
          COALESCE(sal.total_egresos,  0)                AS egresos_efectivo,
          sc.monto_inicial
              + COALESCE(ing.total_efectivo, 0)
              - COALESCE(sal.total_egresos,  0)          AS saldo_actual
      FROM sesiones_caja sc
      LEFT JOIN (
          SELECT sesion_caja_id, SUM(venta_total) AS total_efectivo
          FROM ventas
          WHERE metodo_pago = 'efectivo' AND estado = 'activa'
          GROUP BY sesion_caja_id
      ) ing ON ing.sesion_caja_id = sc.id
      LEFT JOIN (
          SELECT sesion_caja_id, SUM(monto) AS total_egresos
          FROM salidas_caja
          WHERE metodo_pago = 'efectivo'
          GROUP BY sesion_caja_id
      ) sal ON sal.sesion_caja_id = sc.id
      WHERE sc.id = $1
    `;
    const { rows } = await this.pool.query<SaldoActualRow>(sql, [sesionId]);
    return rows.length > 0 ? rows[0] : null;
  }

  // ── RF-03.3 · Cerrar sesión ──────────────────────────────────
  async cerrar(
    sesionId: number,
    montoCierreSistema: number,
    montoCierreReal: number,
    diferencia: number,
  ): Promise<{ id: number; diferencia: number } | null> {
    const sql = `
      UPDATE sesiones_caja
      SET estado                = 'cerrada',
          fecha_cierre          = NOW(),
          monto_cierre_sistema  = $2,
          monto_cierre_real     = $3,
          diferencia            = $4
      WHERE id = $1
        AND estado = 'abierta'
      RETURNING id, diferencia
    `;
    const { rows } = await this.pool.query<{ id: number; diferencia: string }>(
      sql,
      [sesionId, montoCierreSistema, montoCierreReal, diferencia],
    );
    if (rows.length === 0) return null;
    return { id: rows[0].id, diferencia: parseFloat(rows[0].diferencia) };
  }

  // ── RF-03.4 · Resumen completo de cierre ─────────────────────
  async obtenerResumen(sesionId: number): Promise<ResumenCierreRow | null> {
    const sql = `
      SELECT
          sc.id,
          sc.fecha_apertura,
          sc.fecha_cierre,
          sc.monto_inicial,
          COALESCE(ven.total_efectivo,      0) AS ventas_efectivo,
          COALESCE(ven.total_yape,          0) AS ventas_yape,
          COALESCE(ven.total_transferencia, 0) AS ventas_transferencia,
          COALESCE(sal.total_egresos,       0) AS egresos_efectivo,
          sc.monto_cierre_sistema,
          sc.monto_cierre_real,
          sc.diferencia
      FROM sesiones_caja sc
      LEFT JOIN (
          SELECT
              sesion_caja_id,
              SUM(CASE WHEN metodo_pago = 'efectivo'      THEN venta_total ELSE 0 END) AS total_efectivo,
              SUM(CASE WHEN metodo_pago = 'yape'          THEN venta_total ELSE 0 END) AS total_yape,
              SUM(CASE WHEN metodo_pago = 'transferencia' THEN venta_total ELSE 0 END) AS total_transferencia
          FROM ventas WHERE estado = 'activa'
          GROUP BY sesion_caja_id
      ) ven ON ven.sesion_caja_id = sc.id
      LEFT JOIN (
          SELECT sesion_caja_id, SUM(monto) AS total_egresos
          FROM salidas_caja WHERE metodo_pago = 'efectivo'
          GROUP BY sesion_caja_id
      ) sal ON sal.sesion_caja_id = sc.id
      WHERE sc.id = $1
    `;
    const { rows } = await this.pool.query<ResumenCierreRow>(sql, [sesionId]);
    return rows.length > 0 ? rows[0] : null;
  }

  // ── RF-03.5 · Historial de sesiones ─────────────────────────
  async obtenerHistorial(): Promise<HistorialSesionRow[]> {
    const sql = `
      SELECT
          id,
          fecha_apertura,
          fecha_cierre,
          monto_inicial,
          monto_cierre_sistema,
          monto_cierre_real,
          diferencia,
          estado
      FROM sesiones_caja
      ORDER BY fecha_apertura DESC
    `;
    const { rows } = await this.pool.query<HistorialSesionRow>(sql);
    return rows;
  }
}
