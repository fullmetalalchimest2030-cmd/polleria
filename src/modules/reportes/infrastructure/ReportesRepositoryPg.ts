import { Pool } from 'pg';
import { ReportesRepository } from '../domain/ReportesRepository';
import {
  ReporteDiaRow,
  ProductoVendidoRow,
  MermaDetalleRow,
  MermaResumenRow,
  DashboardCajaRow,
  DashboardVentasRow,
  DashboardGastosRow,
  DashboardTopPlatoRow,
  DashboardAlertasRow,
} from '../application/dtos/ReportesQueryDtos';

/**
 * Implementación PostgreSQL del repositorio de Reportes.
 * Queries tomados de queries/reportes/reportes.queries.sql.
 * Solo lectura — D-10.
 */
export class ReportesRepositoryPg implements ReportesRepository {
  constructor(private readonly pool: Pool) {}

  // ── RF-06.1 · Reporte del día ────────────────────────────────
  async obtenerReporteDia(fecha: string): Promise<ReporteDiaRow> {
    const sql = `
      SELECT
          COUNT(*)                                                              AS total_ventas,
          COUNT(*) FILTER (WHERE estado = 'anulada')                            AS ventas_anuladas,
          COALESCE(SUM(venta_total) FILTER (WHERE estado = 'activa'), 0)        AS ingresos_brutos,
          COALESCE(SUM(coste_total) FILTER (WHERE estado = 'activa'), 0)        AS costos_totales,
          COALESCE(SUM(ganancia)    FILTER (WHERE estado = 'activa'), 0)        AS ganancia_bruta,
          COALESCE(SUM(venta_total) FILTER (WHERE estado = 'activa'
              AND metodo_pago = 'efectivo'),      0)                            AS total_efectivo,
          COALESCE(SUM(venta_total) FILTER (WHERE estado = 'activa'
              AND metodo_pago = 'yape'),          0)                            AS total_yape,
          COALESCE(SUM(venta_total) FILTER (WHERE estado = 'activa'
              AND metodo_pago = 'transferencia'), 0)                            AS total_transferencia
      FROM ventas
      WHERE DATE(fecha_hora) = $1
    `;
    const { rows } = await this.pool.query<ReporteDiaRow>(sql, [fecha]);
    // COALESCE garantiza que siempre hay una fila
    return rows[0];
  }

  // ── RF-06.2 · Productos más vendidos ────────────────────────
  async obtenerProductosVendidos(fecha: string): Promise<ProductoVendidoRow[]> {
    const sql = `
      SELECT
          pl.nombre                                 AS plato,
          SUM(dv.cantidad)                          AS cantidad_vendida,
          SUM(dv.subtotal)                          AS ingreso_generado,
          SUM(dv.costo_unitario * dv.cantidad)      AS costo_total
      FROM detalle_venta dv
      JOIN ventas  v  ON v.id  = dv.venta_id
      JOIN platos  pl ON pl.id = dv.plato_id
      WHERE DATE(v.fecha_hora) = $1
        AND v.estado = 'activa'
      GROUP BY pl.nombre
      ORDER BY cantidad_vendida DESC
    `;
    const { rows } = await this.pool.query<ProductoVendidoRow>(sql, [fecha]);
    return rows;
  }

  // ── RF-06.3 · Mermas — detalle ───────────────────────────────
  async obtenerMermasDetalle(desde: string, hasta: string): Promise<MermaDetalleRow[]> {
    const sql = `
      SELECT
          p.nombre        AS producto,
          m.cantidad,
          m.motivo,
          m.costo_perdida,
          m.fecha_hora,
          u.nombre        AS registrado_por
      FROM mermas m
      JOIN productos p ON p.id = m.producto_id
      JOIN usuarios  u ON u.id = m.registrado_por
      WHERE DATE(m.fecha_hora) BETWEEN $1 AND $2
      ORDER BY m.fecha_hora DESC
    `;
    const { rows } = await this.pool.query<MermaDetalleRow>(sql, [desde, hasta]);
    return rows;
  }

  // ── RF-06.3 · Mermas — resumen por producto ──────────────────
  async obtenerMermasResumen(desde: string, hasta: string): Promise<MermaResumenRow[]> {
    const sql = `
      SELECT
          p.nombre              AS producto,
          SUM(m.cantidad)       AS cantidad_total,
          SUM(m.costo_perdida)  AS perdida_total
      FROM mermas m
      JOIN productos p ON p.id = m.producto_id
      WHERE DATE(m.fecha_hora) BETWEEN $1 AND $2
      GROUP BY p.nombre
      ORDER BY perdida_total DESC
    `;
    const { rows } = await this.pool.query<MermaResumenRow>(sql, [desde, hasta]);
    return rows;
  }

  // ── Dashboard · Bloque 1/5: estado de caja ───────────────────
  async obtenerDashboardCaja(): Promise<DashboardCajaRow | null> {
    const sql = `
      SELECT
          sc.id                                        AS sesion_id,
          TRUE                                         AS abierta,
          TO_CHAR(sc.fecha_apertura, 'HH24:MI')        AS hora_apertura,
          sc.monto_inicial
              + COALESCE(ing.total_efectivo, 0)
              - COALESCE(sal.total_egresos,  0)        AS saldo_actual
      FROM sesiones_caja sc
      LEFT JOIN (
          SELECT sesion_caja_id, SUM(venta_total) AS total_efectivo
          FROM ventas
          WHERE metodo_pago = 'efectivo' AND estado = 'activa'
          GROUP BY sesion_caja_id
      ) ing ON ing.sesion_caja_id = sc.id
      LEFT JOIN (
          SELECT sesion_caja_id, SUM(monto) AS total_egresos
          FROM salidas_caja WHERE metodo_pago = 'efectivo'
          GROUP BY sesion_caja_id
      ) sal ON sal.sesion_caja_id = sc.id
      WHERE sc.estado = 'abierta'
      LIMIT 1
    `;
    const { rows } = await this.pool.query<DashboardCajaRow>(sql);
    return rows.length > 0 ? rows[0] : null;
  }

  // ── Dashboard · Bloque 2/5: ventas del día ───────────────────
  async obtenerDashboardVentas(): Promise<DashboardVentasRow> {
    const sql = `
      SELECT
          COUNT(*) FILTER (WHERE estado = 'activa')                             AS total_ventas,
          COALESCE(SUM(venta_total) FILTER (WHERE estado = 'activa'), 0)        AS ingresos_brutos,
          COALESCE(SUM(ganancia)    FILTER (WHERE estado = 'activa'), 0)        AS ganancia_bruta,
          COALESCE(SUM(venta_total) FILTER (WHERE estado = 'activa'
              AND metodo_pago = 'efectivo'),      0)                            AS total_efectivo,
          COALESCE(SUM(venta_total) FILTER (WHERE estado = 'activa'
              AND metodo_pago = 'yape'),          0)                            AS total_yape,
          COALESCE(SUM(venta_total) FILTER (WHERE estado = 'activa'
              AND metodo_pago = 'transferencia'), 0)                            AS total_transferencia
      FROM ventas
      WHERE DATE(fecha_hora) = CURRENT_DATE
    `;
    const { rows } = await this.pool.query<DashboardVentasRow>(sql);
    return rows[0];
  }

  // ── Dashboard · Bloque 3/5: gastos y ganancia neta ───────────
  async obtenerDashboardGastos(): Promise<DashboardGastosRow> {
    const sql = `
      SELECT
          COALESCE(
              (SELECT SUM(monto) FROM salidas_caja
               WHERE tipo = 'gasto'
                 AND DATE(fecha_hora) = CURRENT_DATE), 0)   AS gastos_operativos,
          COALESCE(v.ganancia_bruta, 0)
          - COALESCE(
              (SELECT SUM(monto) FROM salidas_caja
               WHERE tipo = 'gasto'
                 AND DATE(fecha_hora) = CURRENT_DATE), 0)   AS ganancia_neta
      FROM (
          SELECT COALESCE(SUM(ganancia), 0) AS ganancia_bruta
          FROM ventas
          WHERE DATE(fecha_hora) = CURRENT_DATE AND estado = 'activa'
      ) v
    `;
    const { rows } = await this.pool.query<DashboardGastosRow>(sql);
    return rows[0];
  }

  // ── Dashboard · Bloque 4/5: top 3 platos ────────────────────
  async obtenerDashboardTopPlatos(): Promise<DashboardTopPlatoRow[]> {
    const sql = `
      SELECT
          pl.nombre            AS plato,
          SUM(dv.cantidad)     AS cantidad_vendida
      FROM detalle_venta dv
      JOIN ventas  v  ON v.id  = dv.venta_id
      JOIN platos  pl ON pl.id = dv.plato_id
      WHERE DATE(v.fecha_hora) = CURRENT_DATE
        AND v.estado = 'activa'
      GROUP BY pl.nombre
      ORDER BY cantidad_vendida DESC
      LIMIT 3
    `;
    const { rows } = await this.pool.query<DashboardTopPlatoRow>(sql);
    return rows;
  }

  // ── Dashboard · Bloque 5/5: conteo de alertas ───────────────
  async obtenerDashboardAlertas(): Promise<DashboardAlertasRow> {
    const sql = `
      SELECT
          (SELECT COUNT(*) FROM productos
           WHERE activo = TRUE AND stock_actual <= stock_minimo)     AS stock_bajo,
          (SELECT COUNT(*) FROM lotes_gaseosa
           WHERE activo = TRUE
             AND fecha_vencimiento <= CURRENT_DATE + INTERVAL '7 days') AS proximos_a_vencer
    `;
    const { rows } = await this.pool.query<DashboardAlertasRow>(sql);
    return rows[0];
  }
}
