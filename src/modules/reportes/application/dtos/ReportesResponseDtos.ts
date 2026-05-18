/** Respuesta de GET /api/reportes/dia */
export interface ReporteDiaResponseDto {
  fecha: string;
  totalVentas: number;
  ventasAnuladas: number;
  ingresosBrutos: number;
  costosTotales: number;
  gananciaBruta: number;
  totalEfectivo: number;
  totalYape: number;
  totalTransferencia: number;
}

/** Un ítem del ranking de platos */
export interface ProductoVendidoDto {
  plato: string;
  cantidadVendida: number;
  ingresoGenerado: number;
  costoTotal: number;
}

/** Respuesta de GET /api/reportes/productos-vendidos */
export interface ProductosVendidosResponseDto {
  fecha: string;
  ranking: ProductoVendidoDto[];
}

/** Un ítem del detalle de mermas */
export interface MermaDetalleDto {
  producto: string;
  cantidad: number;
  motivo: string;
  costoPerdida: number;
  fechaHora: string;
  registradoPor: string;
}

/** Un ítem del resumen de mermas por producto */
export interface MermaResumenDto {
  producto: string;
  cantidadTotal: number;
  perdidaTotal: number;
}

/** Respuesta de GET /api/reportes/mermas */
export interface ReporteMermasResponseDto {
  desde: string;
  hasta: string;
  detalle: MermaDetalleDto[];
  resumen: MermaResumenDto[];
}

// ── Dashboard ────────────────────────────────────────────────

export interface DashboardCajaDto {
  abierta: boolean;
  sesionId: number | null;
  saldoActual: number | null;
  horaApertura: string | null;
}

export interface DashboardVentasHoyDto {
  totalVentas: number;
  ingresosBrutos: number;
  gananciaBruta: number;
  totalEfectivo: number;
  totalYape: number;
  totalTransferencia: number;
}

export interface DashboardGastosHoyDto {
  gastosOperativos: number;
  gananciaNeta: number;
}

export interface DashboardTopPlatoDto {
  plato: string;
  cantidadVendida: number;
}

export interface DashboardAlertasDto {
  stockBajo: number;
  proximosAVencer: number;
}

/** Respuesta de GET /api/dashboard */
export interface DashboardResponseDto {
  caja: DashboardCajaDto;
  ventasHoy: DashboardVentasHoyDto;
  gastosHoy: DashboardGastosHoyDto;
  topPlatos: DashboardTopPlatoDto[];
  alertas: DashboardAlertasDto;
}
