import { UseCase } from '../../../../shared/application/UseCase';
import { ReportesRepository } from '../../domain/ReportesRepository';
import {
  DashboardResponseDto,
  DashboardCajaDto,
  DashboardTopPlatoDto,
} from '../dtos/ReportesResponseDtos';

/**
 * GET /api/dashboard
 * Ejecuta los 5 bloques en paralelo y ensambla la respuesta.
 * Un solo round-trip para cargar la pantalla principal.
 */
export class ObtenerDashboardUseCase implements UseCase<void, DashboardResponseDto> {
  constructor(private readonly repo: ReportesRepository) {}

  async execute(): Promise<DashboardResponseDto> {
    // Los 5 queries corren en paralelo (Promise.all)
    const [cajaRow, ventasRow, gastosRow, topPlatosRows, alertasRow] = await Promise.all([
      this.repo.obtenerDashboardCaja(),
      this.repo.obtenerDashboardVentas(),
      this.repo.obtenerDashboardGastos(),
      this.repo.obtenerDashboardTopPlatos(),
      this.repo.obtenerDashboardAlertas(),
    ]);

    // Bloque 1: caja — null si no hay sesión abierta
    const caja: DashboardCajaDto = cajaRow
      ? {
          abierta: true,
          sesionId: cajaRow.sesion_id,
          saldoActual: parseFloat(cajaRow.saldo_actual),
          horaApertura: cajaRow.hora_apertura,
        }
      : {
          abierta: false,
          sesionId: null,
          saldoActual: null,
          horaApertura: null,
        };

    // Bloque 4: top 3 platos
    const topPlatos: DashboardTopPlatoDto[] = topPlatosRows.map((r) => ({
      plato: r.plato,
      cantidadVendida: parseInt(r.cantidad_vendida, 10),
    }));

    return {
      caja,
      ventasHoy: {
        totalVentas: parseInt(ventasRow.total_ventas, 10),
        ingresosBrutos: parseFloat(ventasRow.ingresos_brutos),
        gananciaBruta: parseFloat(ventasRow.ganancia_bruta),
        totalEfectivo: parseFloat(ventasRow.total_efectivo),
        totalYape: parseFloat(ventasRow.total_yape),
        totalTransferencia: parseFloat(ventasRow.total_transferencia),
      },
      gastosHoy: {
        gastosOperativos: parseFloat(gastosRow.gastos_operativos),
        gananciaNeta: parseFloat(gastosRow.ganancia_neta),
      },
      topPlatos,
      alertas: {
        stockBajo: parseInt(alertasRow.stock_bajo, 10),
        proximosAVencer: parseInt(alertasRow.proximos_a_vencer, 10),
      },
    };
  }
}
