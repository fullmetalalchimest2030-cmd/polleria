import { CategoriaProducto, EstadoStock, UnidadProducto } from '../../domain/Producto';

export interface ProductoResponseDto {
  id: number;
  nombre: string;
  categoria: CategoriaProducto;
  unidad: UnidadProducto;
  stockActual: number;
  stockMinimo: number;
  costoUnitario: number;
  estadoStock: EstadoStock;
}

export interface ListarProductosResponseDto {
  productos: ProductoResponseDto[];
}

export interface CrearProductoResponseDto {
  id: number;
  nombre: string;
}

export interface EditarProductoResponseDto {
  id: number;
  nombre: string;
  updated: boolean;
}

export interface ConversionResponseDto {
  pollosDescontados: number;
  presasGeneradas: number;
  stockPollosRestante: number;
  stockPresasActual: number;
}

export interface CompraResponseDto {
  stockNuevo: number;
  egresoId: number;
  loteId?: number;
}

export interface MermaResponseDto {
  mermaId: number;
  costoPerdida: number;
  stockNuevo: number;
}

export interface KardexMovimientoDto {
  fechaHora: string;
  tipo: string;
  cantidad: number;
  saldoResultante: number;
  referenciaTipo: string;
  referenciaId: number | null;
  notas: string | null;
}

export interface KardexResponseDto {
  productoId: number;
  movimientos: KardexMovimientoDto[];
}

export interface AlertaStockBajoDto {
  id: number;
  nombre: string;
  categoria: CategoriaProducto;
  unidad: UnidadProducto;
  stockActual: number;
  stockMinimo: number;
}

export interface AlertaVencimientoDto {
  nombre: string;
  cantidad: number;
  fechaVencimiento: string;
  diasRestantes: number;
}

export interface AlertasResponseDto {
  stockBajo: AlertaStockBajoDto[];
  proximosAVencer: AlertaVencimientoDto[];
}
