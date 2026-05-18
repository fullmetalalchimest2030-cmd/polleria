/** Fila del query RF-06.1 · Reporte del día */
export interface ReporteDiaRow {
  total_ventas: string;
  ventas_anuladas: string;
  ingresos_brutos: string;
  costos_totales: string;
  ganancia_bruta: string;
  total_efectivo: string;
  total_yape: string;
  total_transferencia: string;
}

/** Fila del query RF-06.2 · Productos más vendidos */
export interface ProductoVendidoRow {
  plato: string;
  cantidad_vendida: string;
  ingreso_generado: string;
  costo_total: string;
}

/** Fila del query RF-06.3 · Detalle de mermas */
export interface MermaDetalleRow {
  producto: string;
  cantidad: string;
  motivo: string;
  costo_perdida: string;
  fecha_hora: Date;
  registrado_por: string;
}

/** Fila del query RF-06.3 · Resumen de mermas por producto */
export interface MermaResumenRow {
  producto: string;
  cantidad_total: string;
  perdida_total: string;
}

// ── Dashboard ────────────────────────────────────────────────

/** Bloque 1/5: estado de caja */
export interface DashboardCajaRow {
  sesion_id: number;
  abierta: boolean;
  hora_apertura: string;
  saldo_actual: string;
}

/** Bloque 2/5: ventas del día */
export interface DashboardVentasRow {
  total_ventas: string;
  ingresos_brutos: string;
  ganancia_bruta: string;
  total_efectivo: string;
  total_yape: string;
  total_transferencia: string;
}

/** Bloque 3/5: gastos y ganancia neta */
export interface DashboardGastosRow {
  gastos_operativos: string;
  ganancia_neta: string;
}

/** Bloque 4/5: top 3 platos */
export interface DashboardTopPlatoRow {
  plato: string;
  cantidad_vendida: string;
}

/** Bloque 5/5: conteo de alertas */
export interface DashboardAlertasRow {
  stock_bajo: string;
  proximos_a_vencer: string;
}
