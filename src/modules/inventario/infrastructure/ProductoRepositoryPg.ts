import { Pool, PoolClient } from 'pg';
import { InventarioRepository } from '../domain/InventarioRepository';
import { Producto } from '../domain/Producto';
import { StockInsuficienteError } from '../domain/errors/InventarioErrors';
import {
  ProductoListaRow,
  ProductoStockRow,
  KardexMovimientoRow,
  AlertaStockBajoRow,
  AlertaVencimientoRow,
  ConversionResultRow,
  CompraResultRow,
  MermaResultRow,
} from '../application/dtos/InventarioQueryDtos';

/**
 * Implementación PostgreSQL del repositorio de Inventario.
 * Queries tomados de queries/inventario/inventario.queries.sql.
 * Los flujos multi-paso usan transacciones explícitas (BACKEND-08).
 */
export class ProductoRepositoryPg implements InventarioRepository {
  constructor(private readonly pool: Pool) {}

  // ── RF-02.9 · Listar con semáforo ───────────────────────────
  async listarProductos(categoria?: string): Promise<ProductoListaRow[]> {
    const sql = `
      SELECT
          id, nombre, categoria, unidad,
          stock_actual, stock_minimo, costo_unitario,
          CASE
              WHEN stock_actual <= 0            THEN 'critico'
              WHEN stock_actual <= stock_minimo THEN 'bajo'
              ELSE                                   'ok'
          END AS estado_stock
      FROM productos
      WHERE activo = TRUE
        ${categoria ? 'AND categoria = $1' : ''}
      ORDER BY
          CASE WHEN stock_actual <= 0            THEN 1
               WHEN stock_actual <= stock_minimo THEN 2
               ELSE 3
          END, nombre
    `;
    const params = categoria ? [categoria] : [];
    const { rows } = await this.pool.query<ProductoListaRow>(sql, params);
    return rows;
  }

  // ── RF-02.1 · Crear producto ─────────────────────────────────
  async crearProducto(producto: Producto): Promise<{ id: number }> {
    const sql = `
      INSERT INTO productos (nombre, categoria, unidad, stock_actual, stock_minimo, costo_unitario)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id
    `;
    const { rows } = await this.pool.query<{ id: number }>(sql, [
      producto.nombre,
      producto.categoria,
      producto.unidad,
      producto.stockActual,
      producto.stockMinimo,
      producto.costoUnitario,
    ]);
    return { id: rows[0].id };
  }

  // ── RF-02.1 · Editar producto ────────────────────────────────
  async editarProducto(
    id: number,
    campos: { nombre: string; unidad: string; stockMinimo: number; costoUnitario: number },
  ): Promise<boolean> {
    const sql = `
      UPDATE productos
      SET nombre         = $2,
          unidad         = $3,
          stock_minimo   = $4,
          costo_unitario = $5
      WHERE id = $1
    `;
    const result = await this.pool.query(sql, [
      id,
      campos.nombre,
      campos.unidad,
      campos.stockMinimo,
      campos.costoUnitario,
    ]);
    return (result.rowCount ?? 0) > 0;
  }

  // ── Obtener producto por ID (verificación previa) ────────────
  async obtenerProductoPorId(id: number): Promise<ProductoStockRow | null> {
    const sql = `
      SELECT id, nombre, categoria, stock_actual, stock_minimo, costo_unitario, activo
      FROM productos WHERE id = $1
    `;
    const { rows } = await this.pool.query<ProductoStockRow>(sql, [id]);
    return rows.length > 0 ? rows[0] : null;
  }

  // ── RF-02.2 · Conversión pollos → presas (BACKEND-08) ────────
  async convertirPollosAPresas(cantidadPollos: number): Promise<ConversionResultRow> {
    const client: PoolClient = await this.pool.connect();
    try {
      await client.query('BEGIN');

      // Verificar stock de pollos dentro de la transacción
      const { rows: stockRows } = await client.query<{ stock_actual: string }>(
        `SELECT stock_actual FROM productos WHERE categoria = 'pollo_entero' AND activo = TRUE LIMIT 1`,
      );
      if (stockRows.length === 0 || parseFloat(stockRows[0].stock_actual) < cantidadPollos) {
        throw new StockInsuficienteError(
          `Stock de pollos insuficiente. Disponible: ${stockRows[0]?.stock_actual ?? 0}`,
        );
      }

      // Paso A: descontar pollos
      const { rows: pollosRows } = await client.query<{ id: number; stock_actual: string }>(
        `UPDATE productos SET stock_actual = stock_actual - $1
         WHERE categoria = 'pollo_entero' RETURNING id, stock_actual`,
        [cantidadPollos],
      );

      // Paso B: sumar presas
      const { rows: presasRows } = await client.query<{ id: number; stock_actual: string }>(
        `UPDATE productos SET stock_actual = stock_actual + ($1 * 8)
         WHERE categoria = 'presa' RETURNING id, stock_actual`,
        [cantidadPollos],
      );

      // Paso C: kardex salida pollos
      await client.query(
        `INSERT INTO kardex (producto_id, tipo, cantidad, saldo_resultante, referencia_tipo, notas)
         SELECT id, 'salida', -$1, stock_actual, 'produccion',
                'Procesado ' || $1 || ' pollo(s) → ' || ($1 * 8) || ' presas'
         FROM productos WHERE categoria = 'pollo_entero'`,
        [cantidadPollos],
      );

      // Paso D: kardex entrada presas
      await client.query(
        `INSERT INTO kardex (producto_id, tipo, cantidad, saldo_resultante, referencia_tipo, notas)
         SELECT id, 'entrada', ($1 * 8), stock_actual, 'produccion',
                'Producción desde ' || $1 || ' pollo(s) entero(s)'
         FROM productos WHERE categoria = 'presa'`,
        [cantidadPollos],
      );

      await client.query('COMMIT');

      return {
        pollosDescontados: cantidadPollos,
        presasGeneradas: cantidadPollos * 8,
        stockPollosRestante: parseFloat(pollosRows[0].stock_actual),
        stockPresasActual: parseFloat(presasRows[0].stock_actual),
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  // ── RF-02.5 · Registrar compra (BACKEND-08) ──────────────────
  async registrarCompra(params: {
    productoId: number;
    cantidad: number;
    sesionCajaId: number;
    usuarioId: number;
    montoTotal: number;
    metodoPago: string;
    concepto: string;
    fechaVencimiento?: string;
  }): Promise<CompraResultRow> {
    const client: PoolClient = await this.pool.connect();
    try {
      await client.query('BEGIN');

      // Paso A: actualizar stock
      const { rows: stockRows } = await client.query<{ stock_actual: string }>(
        `UPDATE productos SET stock_actual = stock_actual + $2
         WHERE id = $1 RETURNING stock_actual`,
        [params.productoId, params.cantidad],
      );

      // Paso B: kardex entrada
      await client.query(
        `INSERT INTO kardex (producto_id, tipo, cantidad, saldo_resultante, referencia_tipo, notas)
         SELECT $1, 'entrada', $2, stock_actual, 'compra', $3
         FROM productos WHERE id = $1`,
        [params.productoId, params.cantidad, params.concepto],
      );

      // Paso C: egreso en caja
      const { rows: egresoRows } = await client.query<{ id: number }>(
        `INSERT INTO salidas_caja
           (sesion_caja_id, usuario_id, tipo, concepto, monto, metodo_pago, producto_id, cantidad_comprada)
         VALUES ($1, $2, 'egreso', $3, $4, $5, $6, $7)
         RETURNING id`,
        [
          params.sesionCajaId,
          params.usuarioId,
          params.concepto,
          params.montoTotal,
          params.metodoPago,
          params.productoId,
          params.cantidad,
        ],
      );

      // Paso D (solo gaseosas): lote con fecha de vencimiento
      let loteId: number | undefined;
      if (params.fechaVencimiento) {
        const { rows: loteRows } = await client.query<{ id: number }>(
          `INSERT INTO lotes_gaseosa (producto_id, cantidad, fecha_vencimiento)
           VALUES ($1, $2, $3) RETURNING id`,
          [params.productoId, params.cantidad, params.fechaVencimiento],
        );
        loteId = loteRows[0].id;
      }

      await client.query('COMMIT');

      return {
        stockNuevo: parseFloat(stockRows[0].stock_actual),
        egresoId: egresoRows[0].id,
        loteId,
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  // ── RF-02.6 · Registrar merma (BACKEND-08) ───────────────────
  async registrarMerma(params: {
    productoId: number;
    cantidad: number;
    motivo: string;
    usuarioId: number;
  }): Promise<MermaResultRow> {
    const client: PoolClient = await this.pool.connect();
    try {
      await client.query('BEGIN');

      // Paso A: insertar merma (D-09: costo calculado en DB)
      const { rows: mermaRows } = await client.query<{ id: number; costo_perdida: string }>(
        `INSERT INTO mermas (producto_id, cantidad, motivo, registrado_por, costo_perdida)
         SELECT $1, $2, $3, $4, ($2 * costo_unitario)
         FROM productos WHERE id = $1
         RETURNING id, costo_perdida`,
        [params.productoId, params.cantidad, params.motivo, params.usuarioId],
      );

      // Paso B: descontar stock
      const { rows: stockRows } = await client.query<{ stock_actual: string }>(
        `UPDATE productos SET stock_actual = stock_actual - $2
         WHERE id = $1 RETURNING stock_actual`,
        [params.productoId, params.cantidad],
      );

      // Paso C: kardex merma
      await client.query(
        `INSERT INTO kardex (producto_id, tipo, cantidad, saldo_resultante, referencia_tipo, notas)
         SELECT $1, 'merma', -$2, stock_actual, 'merma', 'Motivo: ' || $3
         FROM productos WHERE id = $1`,
        [params.productoId, params.cantidad, params.motivo],
      );

      await client.query('COMMIT');

      return {
        mermaId: mermaRows[0].id,
        costoPerdida: parseFloat(mermaRows[0].costo_perdida),
        stockNuevo: parseFloat(stockRows[0].stock_actual),
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  // ── RF-02.7 · Kardex por rango de fechas ─────────────────────
  async obtenerKardex(
    productoId: number,
    desde: string,
    hasta: string,
  ): Promise<KardexMovimientoRow[]> {
    const sql = `
      SELECT
          k.fecha_hora, k.tipo, k.cantidad, k.saldo_resultante,
          k.referencia_tipo, k.referencia_id, k.notas
      FROM kardex k
      WHERE k.producto_id = $1
        AND k.fecha_hora::DATE BETWEEN $2 AND $3
      ORDER BY k.fecha_hora ASC
    `;
    const { rows } = await this.pool.query<KardexMovimientoRow>(sql, [
      productoId,
      desde,
      hasta,
    ]);
    return rows;
  }

  // ── RF-02.8 · Stock bajo ─────────────────────────────────────
  async obtenerStockBajo(): Promise<AlertaStockBajoRow[]> {
    const sql = `
      SELECT id, nombre, categoria, unidad, stock_actual, stock_minimo
      FROM productos
      WHERE activo = TRUE
        AND stock_actual <= stock_minimo
      ORDER BY (stock_actual - stock_minimo) ASC
    `;
    const { rows } = await this.pool.query<AlertaStockBajoRow>(sql);
    return rows;
  }

  // ── RN-8 · Gaseosas próximas a vencer ───────────────────────
  async obtenerProximosAVencer(diasAnticipacion: number): Promise<AlertaVencimientoRow[]> {
    const sql = `
      SELECT
          p.nombre,
          lg.cantidad,
          lg.fecha_vencimiento,
          (lg.fecha_vencimiento - CURRENT_DATE) AS dias_restantes
      FROM lotes_gaseosa lg
      JOIN productos p ON p.id = lg.producto_id
      WHERE lg.activo = TRUE
        AND lg.fecha_vencimiento <= CURRENT_DATE + ($1 || ' days')::INTERVAL
      ORDER BY lg.fecha_vencimiento ASC
    `;
    const { rows } = await this.pool.query<AlertaVencimientoRow>(sql, [diasAnticipacion]);
    return rows;
  }
}
