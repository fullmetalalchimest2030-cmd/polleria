import { UseCase } from '../../../../shared/application/UseCase';
import { ReportesRepository } from '../../domain/ReportesRepository';
import { ReporteMermasDto } from '../dtos/ReportesRequestDtos';
import {
  ReporteMermasResponseDto,
  MermaDetalleDto,
  MermaResumenDto,
} from '../dtos/ReportesResponseDtos';

/**
 * RF-06.3 · Reporte de mermas del período.
 * Solo admin (validado en el controller).
 * Ejecuta detalle y resumen en paralelo.
 */
export class ObtenerReporteMermasUseCase
  implements UseCase<ReporteMermasDto, ReporteMermasResponseDto>
{
  constructor(private readonly repo: ReportesRepository) {}

  async execute(dto: ReporteMermasDto): Promise<ReporteMermasResponseDto> {
    const [detalleRows, resumenRows] = await Promise.all([
      this.repo.obtenerMermasDetalle(dto.desde, dto.hasta),
      this.repo.obtenerMermasResumen(dto.desde, dto.hasta),
    ]);

    const detalle: MermaDetalleDto[] = detalleRows.map((r) => ({
      producto: r.producto,
      cantidad: parseFloat(r.cantidad),
      motivo: r.motivo,
      costoPerdida: parseFloat(r.costo_perdida),
      fechaHora: r.fecha_hora.toISOString(),
      registradoPor: r.registrado_por,
    }));

    const resumen: MermaResumenDto[] = resumenRows.map((r) => ({
      producto: r.producto,
      cantidadTotal: parseFloat(r.cantidad_total),
      perdidaTotal: parseFloat(r.perdida_total),
    }));

    return { desde: dto.desde, hasta: dto.hasta, detalle, resumen };
  }
}
