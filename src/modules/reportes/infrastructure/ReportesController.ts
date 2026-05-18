import { Request, Response } from 'express';
import { BaseController } from '../../../shared/infrastructure/http/BaseController';
import { ObtenerReporteDiaUseCase } from '../application/usecases/ObtenerReporteDiaUseCase';
import { ObtenerProductosVendidosUseCase } from '../application/usecases/ObtenerProductosVendidosUseCase';
import { ObtenerReporteMermasUseCase } from '../application/usecases/ObtenerReporteMermasUseCase';
import { ObtenerDashboardUseCase } from '../application/usecases/ObtenerDashboardUseCase';

type AuthRequest = Request & { user?: { id: number; rol: string } };

function hoy(): string {
  return new Date().toISOString().slice(0, 10);
}

function fechaHace7Dias(): string {
  const d = new Date();
  d.setDate(d.getDate() - 7);
  return d.toISOString().slice(0, 10);
}

function esFechaValida(s: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(s);
}

export class ReportesController extends BaseController {
  constructor(
    private readonly reporteDia: ObtenerReporteDiaUseCase,
    private readonly productosVendidos: ObtenerProductosVendidosUseCase,
    private readonly reporteMermas: ObtenerReporteMermasUseCase,
    private readonly dashboard: ObtenerDashboardUseCase,
  ) {
    super();
  }

  async execute(_req: Request, _res: Response): Promise<void> {}

  // ── GET /api/reportes/dia ────────────────────────────────────
  dia = async (req: Request, res: Response): Promise<void> => {
    try {
      const fecha = typeof req.query.fecha === 'string' ? req.query.fecha : hoy();

      if (!esFechaValida(fecha)) {
        this.badRequest(res, 'La fecha debe tener formato YYYY-MM-DD');
        return;
      }

      const resultado = await this.reporteDia.execute({ fecha });
      this.ok(res, resultado);
    } catch (err) {
      this.serverError(res, err);
    }
  };

  // ── GET /api/reportes/productos-vendidos ─────────────────────
  productosVendidosHandler = async (req: Request, res: Response): Promise<void> => {
    try {
      const fecha = typeof req.query.fecha === 'string' ? req.query.fecha : hoy();

      if (!esFechaValida(fecha)) {
        this.badRequest(res, 'La fecha debe tener formato YYYY-MM-DD');
        return;
      }

      const resultado = await this.productosVendidos.execute({ fecha });
      this.ok(res, resultado);
    } catch (err) {
      this.serverError(res, err);
    }
  };

  // ── GET /api/reportes/mermas ─────────────────────────────────
  mermas = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      // BACKEND-01: solo admin
      if (req.user?.rol !== 'admin') {
        this.forbidden(res, 'Solo el administrador puede ver el reporte de mermas');
        return;
      }

      const desde = typeof req.query.desde === 'string' ? req.query.desde : fechaHace7Dias();
      const hasta = typeof req.query.hasta === 'string' ? req.query.hasta : hoy();

      if (!esFechaValida(desde) || !esFechaValida(hasta)) {
        this.badRequest(res, 'Las fechas deben tener formato YYYY-MM-DD');
        return;
      }

      const resultado = await this.reporteMermas.execute({ desde, hasta });
      this.ok(res, resultado);
    } catch (err) {
      this.serverError(res, err);
    }
  };

  // ── GET /api/dashboard ───────────────────────────────────────
  dashboardHandler = async (_req: Request, res: Response): Promise<void> => {
    try {
      const resultado = await this.dashboard.execute();
      this.ok(res, resultado);
    } catch (err) {
      this.serverError(res, err);
    }
  };
}
