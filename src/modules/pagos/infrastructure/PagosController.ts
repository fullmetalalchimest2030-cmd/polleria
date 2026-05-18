import { Request, Response } from 'express';
import { BaseController } from '../../../shared/infrastructure/http/BaseController';
import { ObtenerResumenPagosUseCase } from '../application/usecases/ObtenerResumenPagosUseCase';

function hoy(): string {
  return new Date().toISOString().slice(0, 10);
}

function esFechaValida(s: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(s);
}

export class PagosController extends BaseController {
  constructor(
    private readonly obtenerResumen: ObtenerResumenPagosUseCase,
  ) {
    super();
  }

  async execute(_req: Request, _res: Response): Promise<void> {}

  // ── GET /api/pagos/resumen ───────────────────────────────────
  resumen = async (req: Request, res: Response): Promise<void> => {
    try {
      const fecha = typeof req.query.fecha === 'string' ? req.query.fecha : hoy();

      if (!esFechaValida(fecha)) {
        this.badRequest(res, 'La fecha debe tener formato YYYY-MM-DD');
        return;
      }

      const resultado = await this.obtenerResumen.execute({ fecha });
      this.ok(res, resultado);
    } catch (err) {
      this.serverError(res, err);
    }
  };
}
