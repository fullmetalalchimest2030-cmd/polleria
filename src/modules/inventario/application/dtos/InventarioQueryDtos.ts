import { CategoriaProducto, EstadoStock, UnidadProducto } from '../../domain/Producto';

/** Fila de RF-02.9 (lista con semáforo) */
export interface ProductoListaRow {
  id: number;
  nombre: string;
  categoria: CategoriaProducto;
  unidad: UnidadProducto;
  stock_actual: string;
  stock_minimo: string;
  costo_unitario: string;
  estado_stock: EstadoStock;
}

/** Fila mínima para verificar stock y categoría */
export interface ProductoStockRow {
  id: number;
  nombre: string;
  categoria: CategoriaProducto;
  stock_actual: string;
  stock_minimo: string;
  costo_unitario: string;
  activo: boolean;
}

/** Fila de RF-02.7 (kardex) */
export interface KardexMovimientoRow {
  fecha_hora: Date;
  tipo: string;
  cantidad: string;
  saldo_resultante: string;
  referencia_tipo: string;
  referencia_id: number | null;
  notas: string | null;
}

/** Fila de RF-02.8 (stock bajo) */
export interface AlertaStockBajoRow {
  id: number;
  nombre: string;
  categoria: CategoriaProducto;
  unidad: UnidadProducto;
  stock_actual: string;
  stock_minimo: string;
}

/** Fila de RN-8 (vencimiento gaseosas) */
export interface AlertaVencimientoRow {
  nombre: string;
  cantidad: string;
  fecha_vencimiento: Date;
  dias_restantes: string;
}

/** Resultado de la conversión pollos → presas */
export interface ConversionResultRow {
  pollosDescontados: number;
  presasGeneradas: number;
  stockPollosRestante: number;
  stockPresasActual: number;
}

/** Resultado de registrar una compra */
export interface CompraResultRow {
  stockNuevo: number;
  egresoId: number;
  loteId?: number;
}

/** Resultado de registrar una merma */
export interface MermaResultRow {
  mermaId: number;
  costoPerdida: number;
  stockNuevo: number;
}
