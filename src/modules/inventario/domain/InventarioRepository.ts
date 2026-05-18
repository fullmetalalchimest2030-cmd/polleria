import { Producto } from './Producto';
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
 * Contrato del repositorio de Inventario.
 * Cada método corresponde a uno o más queries del .sql.
 */
export interface InventarioRepository {
  // ── Productos ────────────────────────────────────────────────
  listarProductos(categoria?: string): Promise<ProductoListaRow[]>;
  crearProducto(producto: Producto): Promise<{ id: number }>;
  editarProducto(
    id: number,
    campos: { nombre: string; unidad: string; stockMinimo: number; costoUnitario: number },
  ): Promise<boolean>;
  obtenerProductoPorId(id: number): Promise<ProductoStockRow | null>;

  // ── Conversión pollos → presas (RN-4, BACKEND-08) ────────────
  convertirPollosAPresas(cantidadPollos: number): Promise<ConversionResultRow>;

  // ── Compra de insumo (BACKEND-08) ────────────────────────────
  registrarCompra(params: {
    productoId: number;
    cantidad: number;
    sesionCajaId: number;
    usuarioId: number;
    montoTotal: number;
    metodoPago: string;
    concepto: string;
    fechaVencimiento?: string;
  }): Promise<CompraResultRow>;

  // ── Merma (BACKEND-08) ───────────────────────────────────────
  registrarMerma(params: {
    productoId: number;
    cantidad: number;
    motivo: string;
    usuarioId: number;
  }): Promise<MermaResultRow>;

  // ── Kardex ───────────────────────────────────────────────────
  obtenerKardex(
    productoId: number,
    desde: string,
    hasta: string,
  ): Promise<KardexMovimientoRow[]>;

  // ── Alertas ──────────────────────────────────────────────────
  obtenerStockBajo(): Promise<AlertaStockBajoRow[]>;
  obtenerProximosAVencer(diasAnticipacion: number): Promise<AlertaVencimientoRow[]>;
}
