import { UseCase } from '../../../../shared/application/UseCase';
import { InventarioRepository } from '../../domain/InventarioRepository';
import { AlertasResponseDto } from '../dtos/InventarioResponseDtos';

/** BACKEND-07: días de anticipación para alerta de vencimiento (configurable) */
const DIAS_ANTICIPACION_VENCIMIENTO = parseInt(
  process.env.DIAS_ALERTA_VENCIMIENTO ?? '7',
  10,
);

/**
 * RF-02.8 + RN-8 · Alertas unificadas de inventario.
 * D-06: un solo endpoint devuelve stock bajo + próximos a vencer.
 * BACKEND-06: el backend decide cuándo consultar.
 * BACKEND-07: días de anticipación configurables por env var.
 */
export class ObtenerAlertasUseCase implements UseCase<void, AlertasResponseDto> {
  constructor(private readonly repo: InventarioRepository) {}

  async execute(): Promise<AlertasResponseDto> {
    // Ejecutar ambas consultas en paralelo (D-06)
    const [stockBajoRows, vencimientoRows] = await Promise.all([
      this.repo.obtenerStockBajo(),
      this.repo.obtenerProximosAVencer(DIAS_ANTICIPACION_VENCIMIENTO),
    ]);

    return {
      stockBajo: stockBajoRows.map((r) => ({
        id: r.id,
        nombre: r.nombre,
        categoria: r.categoria,
        unidad: r.unidad,
        stockActual: parseFloat(r.stock_actual),
        stockMinimo: parseFloat(r.stock_minimo),
      })),
      proximosAVencer: vencimientoRows.map((r) => ({
        nombre: r.nombre,
        cantidad: parseFloat(r.cantidad),
        fechaVencimiento: r.fecha_vencimiento.toISOString().slice(0, 10),
        diasRestantes: parseInt(r.dias_restantes, 10),
      })),
    };
  }
}
