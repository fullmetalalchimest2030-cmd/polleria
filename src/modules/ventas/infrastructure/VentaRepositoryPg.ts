import { Pool, PoolClient } from 'pg';
import { VentaRepository } from '../domain/VentaRepository';
import { ItemPedido } from '../domain/Venta';
import {
  EstadoCajaRow,
  PlatoMenuRow,
  StockInsuficienteRow,
  VentaCabeceraPersistidaRow,
  TicketRow,
  HistorialVentaRow,
} from '../application/dtos/VentasQueryDtos';

/**
 * Implementación PostgreSQL del repositorio de Ventas.
 * Queries tomados de queries/ventas/ventas.queries.sql.
 */
export class VentaRepositoryPg implements VentaRepository {
  constructor(private readonly pool: Pool) {}

  // ── RF-01.5 · Estado de caja ─────────────────────────────────
  async obtenerEstadoCaja(): Promise<EstadoCajaRow | null> {
    const sql = `
      SELECT id AS sesion_caja_id, monto_inicial, fecha_apertura
      FROM sesiones_caja
      WHERE estado = 'abierta'
      LIMIT 1
    `;
    const { rows } = await this.pool.query<EstadoCajaRow>(sql);
    return rows.length > 0 ? rows[0] : null;
  }

  // ── RF-01.1+01.2 · Menú completo ────────────────────────────
  async obtenerMenu(): Promise<PlatoMenuRow[]> {
    const sql = `
      SELECT
          pl.id              AS plato_id,
          pl.nombre,
          pl.precio_venta,
          COALESCE(SUM(r.cantidad * p.costo_unitario), 0) AS costo_unitario_plato
      FROM platos pl
      LEFT JOIN recetas   r ON r.plato_id  = pl.id
      LEFT JOIN productos p ON p.id        = r.producto_id
      WHERE pl.activo = TRUE
      GROUP BY pl.id, pl.nombre, pl.precio_venta
      ORDER BY pl.nombre
    `;
    const { rows } = await this.pool.query<PlatoMenuRow>(sql);
    return rows;
  }

  // ── RF-01.1+01.2 · Plato individual ─────────────────────────
  async obtenerPlatoPorId(platoId: number): Promise<PlatoMenuRow | null> {
    const sql = `
      SELECT
          pl.id              AS plato_id,
          pl.nombre,
          pl.precio_venta,
          COALESCE(SUM(r.cantidad * p.costo_unitario), 0) AS costo_unitario_plato
      FROM platos pl
      LEFT JOIN recetas   r ON r.plato_id  = pl.id
      LEFT JOIN productos p ON p.id        = r.producto_id
      WHERE pl.id = $1
        AND pl.activo = TRUE
      GROUP BY pl.id, pl.nombre, pl.precio_venta
    `;
    const { rows } = await this.pool.query<PlatoMenuRow>(sql, [platoId]);
    return rows.length > 0 ? rows[0] : null;
  }

  // ── BACKEND-04 · Verificar stock de un plato×cantidad ────────
  async verificarStockPlato(
    platoId: number,
    cantidad: number,
  ): Promise<StockInsuficienteRow[]> {
    const sql = `
      SELECT
          p.id              AS producto_id,
          p.nombre          AS insumo,
          p.stock_actual,
          (r.cantidad * $2) AS cantidad_requerida
      FROM recetas r
      JOIN productos p ON p.id = r.producto_id
      WHERE r.plato_id = $1
        AND p.stock_actual < (r.cantidad * $2)
    `;
    const { rows } = await this.pool.query<StockInsuficienteRow>(sql, [platoId, cantidad]);
    return rows;
  }

  // ── RF-01.1→01.4 · Confirmar venta (BACKEND-08, 6 pasos) ────
  async confirmarVenta(params: {
    sesionCajaId: number;
    usuarioId: number;
    metodoPago: string;
    canal: string;
    ventaTotal: number;
    costeTotal: number;
    items: ItemPedido[];
  }): Promise<VentaCabeceraPersistidaRow> {
    const client: PoolClient = await this.pool.connect();
    try {
      await client.query('BEGIN');

      // Paso 1: INSERT cabecera de venta
      const { rows: ventaRows } = await client.query<{ id: number; fecha_hora: Date }>(
        `INSERT INTO ventas (sesion_caja_id, usuario_id, metodo_pago, venta_total, coste_total, canal)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id, fecha_hora`,
        [
          params.sesionCajaId,
          params.usuarioId,
          params.metodoPago,
          params.ventaTotal,
          params.costeTotal,
          params.canal,
        ],
      );
      const ventaId = ventaRows[0].id;

      // Paso 2: INSERT detalle_venta (una fila por ítem)
      for (const item of params.items) {
        await client.query(
          `INSERT INTO detalle_venta (venta_id, plato_id, cantidad, precio_unitario, costo_unitario)
           VALUES ($1, $2, $3, $4, $5)`,
          [ventaId, item.platoId, item.cantidad, item.precioUnitario, item.costoUnitarioPlato],
        );
      }

      // Paso 3 (Paso A): UPDATE stock — descuento por receta
      await client.query(
        `UPDATE productos
         SET stock_actual = stock_actual - insumos.total_usado
         FROM (
             SELECT r.producto_id, SUM(r.cantidad * dv.cantidad) AS total_usado
             FROM detalle_venta dv
             JOIN recetas r ON r.plato_id = dv.plato_id
             WHERE dv.venta_id = $1
             GROUP BY r.producto_id
         ) AS insumos
         WHERE productos.id = insumos.producto_id`,
        [ventaId],
      );

      // Paso 4 (Paso B): INSERT kardex — salida por venta
      // D-05: primero UPDATE stock, luego leer stock_actual para kardex
      await client.query(
        `INSERT INTO kardex (producto_id, tipo, cantidad, saldo_resultante, referencia_tipo, referencia_id)
         SELECT
             insumos.producto_id,
             'salida',
             -insumos.total_usado,
             p.stock_actual,
             'venta',
             $1
         FROM (
             SELECT r.producto_id, SUM(r.cantidad * dv.cantidad) AS total_usado
             FROM detalle_venta dv
             JOIN recetas r ON r.plato_id = dv.plato_id
             WHERE dv.venta_id = $1
             GROUP BY r.producto_id
         ) AS insumos
         JOIN productos p ON p.id = insumos.producto_id`,
        [ventaId],
      );

      await client.query('COMMIT');

      return { id: ventaId, fecha_hora: ventaRows[0].fecha_hora };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  // ── RF-01.6 · Ticket ─────────────────────────────────────────
  async obtenerTicket(ventaId: number): Promise<TicketRow[]> {
    const sql = `
      SELECT
          v.id            AS nro_venta,
          v.fecha_hora,
          v.canal,
          v.metodo_pago,
          v.venta_total,
          v.coste_total,
          v.ganancia,
          v.estado,
          pl.nombre       AS plato,
          dv.cantidad,
          dv.precio_unitario,
          dv.subtotal
      FROM ventas v
      JOIN detalle_venta dv ON dv.venta_id = v.id
      JOIN platos pl        ON pl.id       = dv.plato_id
      WHERE v.id = $1
      ORDER BY dv.id
    `;
    const { rows } = await this.pool.query<TicketRow>(sql, [ventaId]);
    return rows;
  }

  // ── RF-01.7 · Anular venta (BACKEND-08, 3 pasos) ─────────────
  async anularVenta(
    ventaId: number,
    usuarioId: number,
  ): Promise<{ ventaId: number; fechaAnulacion: Date } | null> {
    const client: PoolClient = await this.pool.connect();
    try {
      await client.query('BEGIN');

      // Paso A: marcar como anulada
      const { rows: updateRows } = await client.query<{
        id: number;
        fecha_anulacion: Date;
      }>(
        `UPDATE ventas
         SET estado          = 'anulada',
             anulado_por     = $2,
             fecha_anulacion = NOW()
         WHERE id = $1
           AND estado = 'activa'
         RETURNING id, fecha_anulacion`,
        [ventaId, usuarioId],
      );

      // Si no afectó filas, la venta no estaba activa
      if (updateRows.length === 0) {
        await client.query('ROLLBACK');
        return null;
      }

      // Paso B: devolver stock
      await client.query(
        `UPDATE productos
         SET stock_actual = stock_actual + insumos.total_usado
         FROM (
             SELECT r.producto_id, SUM(r.cantidad * dv.cantidad) AS total_usado
             FROM detalle_venta dv
             JOIN recetas r ON r.plato_id = dv.plato_id
             WHERE dv.venta_id = $1
             GROUP BY r.producto_id
         ) AS insumos
         WHERE productos.id = insumos.producto_id`,
        [ventaId],
      );

      // Paso C: kardex reversa
      // D-05: stock ya fue revertido en Paso B; leemos el valor actualizado
      await client.query(
        `INSERT INTO kardex (producto_id, tipo, cantidad, saldo_resultante, referencia_tipo, referencia_id, notas)
         SELECT
             insumos.producto_id,
             'entrada',
             insumos.total_usado,
             p.stock_actual,
             'venta',
             $1,
             'Reversa por anulación de venta'
         FROM (
             SELECT r.producto_id, SUM(r.cantidad * dv.cantidad) AS total_usado
             FROM detalle_venta dv
             JOIN recetas r ON r.plato_id = dv.plato_id
             WHERE dv.venta_id = $1
             GROUP BY r.producto_id
         ) AS insumos
         JOIN productos p ON p.id = insumos.producto_id`,
        [ventaId],
      );

      await client.query('COMMIT');

      return { ventaId: updateRows[0].id, fechaAnulacion: updateRows[0].fecha_anulacion };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  // ── RF-01.8 · Historial ──────────────────────────────────────
  async obtenerHistorial(fecha: string, estado: string): Promise<HistorialVentaRow[]> {
    const sql = `
      SELECT
          v.id            AS nro_venta,
          v.fecha_hora,
          v.canal,
          v.metodo_pago,
          v.venta_total,
          v.ganancia,
          v.estado
      FROM ventas v
      WHERE DATE(v.fecha_hora) = $1
        AND ($2 = 'todas' OR v.estado = $2)
      ORDER BY v.fecha_hora DESC
    `;
    const { rows } = await this.pool.query<HistorialVentaRow>(sql, [fecha, estado]);
    return rows;
  }
}
