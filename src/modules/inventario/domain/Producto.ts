export type CategoriaProducto =
  | 'pollo_entero'
  | 'presa'
  | 'papa'
  | 'verdura'
  | 'crema'
  | 'gaseosa'
  | 'aceite'
  | 'otro';

export type UnidadProducto = 'und' | 'kg' | 'lt' | 'por';
export type EstadoStock = 'ok' | 'bajo' | 'critico';

export interface ProductoProps {
  nombre: string;
  categoria: CategoriaProducto;
  unidad: UnidadProducto;
  stockActual: number;
  stockMinimo: number;
  costoUnitario: number;
  activo?: boolean;
}

/**
 * Entidad Producto del inventario.
 * Encapsula el semáforo de stock y la regla de categoría gaseosa.
 */
export class Producto {
  private constructor(
    readonly id: number | null,
    private props: ProductoProps,
  ) {}

  static crear(props: ProductoProps): Producto {
    if (!props.nombre || props.nombre.trim().length === 0) {
      throw new Error('El nombre del producto no puede estar vacío');
    }
    if (props.stockActual < 0) {
      throw new Error('El stock inicial no puede ser negativo');
    }
    if (props.stockMinimo < 0) {
      throw new Error('El stock mínimo no puede ser negativo');
    }
    if (props.costoUnitario < 0) {
      throw new Error('El costo unitario no puede ser negativo');
    }
    return new Producto(null, { ...props, activo: true });
  }

  static reconstituir(id: number, props: ProductoProps): Producto {
    return new Producto(id, props);
  }

  get nombre(): string { return this.props.nombre; }
  get categoria(): CategoriaProducto { return this.props.categoria; }
  get unidad(): UnidadProducto { return this.props.unidad; }
  get stockActual(): number { return this.props.stockActual; }
  get stockMinimo(): number { return this.props.stockMinimo; }
  get costoUnitario(): number { return this.props.costoUnitario; }
  get activo(): boolean { return this.props.activo ?? true; }

  /** Semáforo de stock — calculado en DB (RF-02.9), replicado aquí para lógica de dominio */
  get estadoStock(): EstadoStock {
    if (this.props.stockActual <= 0) return 'critico';
    if (this.props.stockActual <= this.props.stockMinimo) return 'bajo';
    return 'ok';
  }

  /** RN-8: las gaseosas requieren fecha de vencimiento al comprar */
  get requiereLote(): boolean {
    return this.props.categoria === 'gaseosa';
  }

  tieneStockSuficiente(cantidad: number): boolean {
    return this.props.stockActual >= cantidad;
  }
}
