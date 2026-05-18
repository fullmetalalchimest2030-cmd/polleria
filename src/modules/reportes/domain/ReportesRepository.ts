import {
  ReporteDiaRow,
  ProductoVendidoRow,
  MermaDetalleRow,
  MermaResumenRow,
  DashboardCajaRow,
  DashboardVentasRow,
  DashboardGastosRow,
  DashboardTopPlatoRow,
  DashboardAlertasRow,
} from '../application/dtos/ReportesQueryDtos';

/**
 * Contrato del repositorio de Reportes.
 * Solo lectura — D-10: módulo CQRS light, sin escritura.
 */
export interface ReportesRepository {
  // ── Reportes ─────────────────────────────────────────────────
  obtenerReporteDia(fecha: string): Promise<ReporteDiaRow>;
  obtenerProductosVendidos(fecha: string): Promise<ProductoVendidoRow[]>;
  obtenerMermasDetalle(desde: string, hasta: string): Promise<MermaDetalleRow[]>;
  obtenerMermasResumen(desde: string, hasta: string): Promise<MermaResumenRow[]>;

  // ── Dashboard (5 queries en paralelo) ────────────────────────
  obtenerDashboardCaja(): Promise<DashboardCajaRow | null>;
  obtenerDashboardVentas(): Promise<DashboardVentasRow>;
  obtenerDashboardGastos(): Promise<DashboardGastosRow>;
  obtenerDashboardTopPlatos(): Promise<DashboardTopPlatoRow[]>;
  obtenerDashboardAlertas(): Promise<DashboardAlertasRow>;
}
