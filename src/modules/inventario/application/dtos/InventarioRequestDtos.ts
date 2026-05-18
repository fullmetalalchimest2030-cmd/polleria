import { CategoriaProducto, UnidadProducto } from '../../domain/Producto';

export interface CrearProductoDto {
  nombre: string;
  categoria: CategoriaProducto;
  unidad: UnidadProducto;
  stockInicial: number;
  stockMinimo: number;
  costoUnitario: number;
}

export interface EditarProductoDto {
  id: number;
  nombre: string;
  unidad: string;
  stockMinimo: number;
  costoUnitario: number;
}

export interface ListarProductosDto {
  categoria?: string;
}

export interface ConvertirPollosDto {
  cantidadPollos: number;
}

export interface RegistrarCompraDto {
  productoId: number;
  cantidad: number;
  montoTotal: number;
  metodoPago: 'efectivo' | 'yape' | 'transferencia';
  concepto: string;
  fechaVencimiento?: string; // YYYY-MM-DD, requerido para gaseosas
  usuarioId: number;
  sesionCajaId: number;
}

export interface RegistrarMermaDto {
  productoId: number;
  cantidad: number;
  motivo: 'vencimiento' | 'deterioro' | 'error';
  usuarioId: number;
}

export interface ObtenerKardexDto {
  productoId: number;
  desde: string; // YYYY-MM-DD
  hasta: string; // YYYY-MM-DD
}
