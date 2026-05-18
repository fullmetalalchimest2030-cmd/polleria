/** Fila del query RF-01.5 · Estado de caja */
export interface EstadoCajaRow {
  sesion_caja_id: number;
  monto_inicial: string;
  fecha_apertura: Date;
}

/** Fila del query RF-01.1+01.2 · Menú / plato individual */
export interface PlatoMenuRow {
  plato_id: number;
  nombre: string;
  precio_venta: string;
  costo_unitario_plato: string;
}

/** Fila del query de verificación de stock (sin filas = OK) */
export interface StockInsuficienteRow {
  producto_id: number;
  insumo: string;
  stock_actual: string;
  cantidad_requerida: string;
}

/** Fila RETURNING tras insertar la cabecera de venta */
export interface VentaCabeceraPersistidaRow {
  id: number;
  fecha_hora: Date;
}

/** Fila del query RF-01.6 · Ticket (una fila por ítem) */
export interface TicketRow {
  nro_venta: number;
  fecha_hora: Date;
  canal: string;
  metodo_pago: string;
  venta_total: string;
  coste_total: string;
  ganancia: string;
  estado: string;
  plato: string;
  cantidad: string;
  precio_unitario: string;
  subtotal: string;
}

/** Fila del query RF-01.8 · Historial */
export interface HistorialVentaRow {
  nro_venta: number;
  fecha_hora: Date;
  canal: string;
  metodo_pago: string;
  venta_total: string;
  ganancia: string;
  estado: string;
}
