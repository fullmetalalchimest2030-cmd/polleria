export type EstadoVenta = 'activa' | 'anulada';
export type CanalVenta = 'mostrador' | 'whatsapp';
export type MetodoPagoVenta = 'efectivo' | 'yape' | 'transferencia';

export interface ItemPedido {
  platoId: number;
  cantidad: number;
  precioUnitario: number;
  costoUnitarioPlato: number;
}

export interface VentaProps {
  sesionCajaId: number;
  usuarioId: number;
  metodoPago: MetodoPagoVenta;
  canal: CanalVenta;
  items: ItemPedido[];
  ventaTotal: number;
  costeTotal: number;
  estado: EstadoVenta;
  fechaHora?: Date;
  anuladoPor?: number | null;
  fechaAnulacion?: Date | null;
}

/**
 * Aggregate Root del módulo Ventas.
 *
 * BACKEND-03: venta_total y coste_total se acumulan en memoria
 * antes de persistir. La DB no los calcula; los recibe ya listos.
 *
 * D-01: ganancia = venta_total - coste_total es columna GENERATED en DB.
 * D-03: costo_unitario_plato se desnormaliza en detalle_venta.
 */
export class Venta {
  private constructor(
    readonly id: number | null,
    readonly props: VentaProps,
  ) {}

  // ── Factory: construir pedido desde items ────────────────────
  static crear(params: {
    sesionCajaId: number;
    usuarioId: number;
    metodoPago: MetodoPagoVenta;
    canal: CanalVenta;
    items: ItemPedido[];
  }): Venta {
    if (params.items.length === 0) {
      throw new Error('El pedido debe tener al menos un ítem');
    }

    // BACKEND-03: acumular totales en memoria
    let ventaTotal = 0;
    let costeTotal = 0;

    for (const item of params.items) {
      if (item.cantidad <= 0) {
        throw new Error(`La cantidad del plato ${item.platoId} debe ser mayor a cero`);
      }
      ventaTotal += item.precioUnitario * item.cantidad;
      costeTotal += item.costoUnitarioPlato * item.cantidad;
    }

    return new Venta(null, {
      ...params,
      ventaTotal: Math.round(ventaTotal * 100) / 100,
      costeTotal: Math.round(costeTotal * 100) / 100,
      estado: 'activa',
    });
  }

  static reconstituir(id: number, props: VentaProps): Venta {
    return new Venta(id, props);
  }

  get ventaTotal(): number { return this.props.ventaTotal; }
  get costeTotal(): number { return this.props.costeTotal; }
  get ganancia(): number {
    return Math.round((this.props.ventaTotal - this.props.costeTotal) * 100) / 100;
  }
  get estado(): EstadoVenta { return this.props.estado; }
  get estaActiva(): boolean { return this.props.estado === 'activa'; }
}
