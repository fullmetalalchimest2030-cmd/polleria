import { Request, Response } from 'express';
import { Pool } from 'pg';
import { BaseController } from '../../../shared/infrastructure/http/BaseController';
import { RegistrarEgresoUseCase } from '../application/usecases/RegistrarEgresoUseCase';
import { RegistrarGastoUseCase } from '../application/usecases/RegistrarGastoUseCase';
import { ObtenerResumenGastosUseCase } from '../application/usecases/ObtenerResumenGastosUseCase';
import { ObtenerGananciaDiaUseCase } from '../application/usecases/ObtenerGananciaDiaUseCase';
import { CajaRequeridaError, MontoInvalidoError, ConceptoVacioError } from '../domain/errors/GastosErrors';
import { MetodoPago } from '../domain/Salida';

const METODOS_VALIDOS: MetodoPago[] = ['efectivo', 'yape', 'transferencia'];

/** Devuelve la fecha de hoy en formato YYYY-MM-DD (zona local del servidor) */
function hoy(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Valida que un string tenga formato YYYY-MM-DD */
function esFechaValida(s: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(s);
}

export class GastosController extends BaseController {
  constructor(
    private readonly registrarEgreso: RegistrarEgresoUseCase,
    private readonly registrarGasto: RegistrarGastoUseCase,
    private readonly obtenerResumen: ObtenerResumenGastosUseCase,
    private readonly obtenerGanancia: ObtenerGananciaDiaUseCase,
    private readonly pool: Pool,
  ) {
    super();
  }

  async execute(_req: Request, _res: Response): Promise<void> {}

  // ── Helpers privados ─────────────────────────────────────────

  /**
   * Consulta la sesión de caja abierta directamente en el controller.
   * Evita acoplar los use cases de gastos al repositorio de caja.
   */
  private async obtenerSesionAbierta(): Promise<number | null> {
    const { rows } = await this.pool.query<{ id: number }>(
      `SELECT id FROM sesiones_caja WHERE estado = 'abierta' LIMIT 1`,
    );
    return rows.length > 0 ? rows[0].id : null;
  }

  private parsearBodySalida(body: Record<string, unknown>): {
    concepto: string;
    monto: number;
    metodoPago: MetodoPago;
  } | { error: string; status: 422 } {
    const { concepto, monto, metodo_pago } = body;

    if (typeof concepto !== 'string' || concepto.trim().length === 0) {
      return { error: 'concepto es requerido y no puede estar vacío', status: 422 };
    }
    if (typeof monto !== 'number' || monto <= 0) {
      return { error: 'monto debe ser un número mayor a cero', status: 422 };
    }
    if (!METODOS_VALIDOS.includes(metodo_pago as MetodoPago)) {
      return { error: `metodo_pago debe ser uno de: ${METODOS_VALIDOS.join(', ')}`, status: 422 };
    }

    return { concepto: concepto.trim(), monto, metodoPago: metodo_pago as MetodoPago };
  }

  // ── POST /api/egresos ────────────────────────────────────────
  egreso = async (req: Request, res: Response): Promise<void> => {
    try {
      const sesionCajaId = await this.obtenerSesionAbierta();
      if (!sesionCajaId) {
        this.conflict(res, 'No hay ninguna sesión de caja abierta.');
        return;
      }

      const parsed = this.parsearBodySalida(req.body as Record<string, unknown>);
      if ('error' in parsed) {
        res.status(parsed.status).json({ success: false, message: parsed.error });
        return;
      }

      const usuarioId = (req as Request & { user?: { id: number } }).user?.id ?? 0;

      const resultado = await this.registrarEgreso.execute({
        ...parsed,
        usuarioId,
        sesionCajaId,
      });

      this.created(res, resultado);
    } catch (err) {
      if (err instanceof CajaRequeridaError) {
        this.conflict(res, err.message);
      } else if (err instanceof MontoInvalidoError || err instanceof ConceptoVacioError) {
        res.status(422).json({ success: false, message: (err as Error).message });
      } else {
        this.serverError(res, err);
      }
    }
  };

  // ── POST /api/gastos ─────────────────────────────────────────
  gasto = async (req: Request, res: Response): Promise<void> => {
    try {
      const sesionCajaId = await this.obtenerSesionAbierta();
      if (!sesionCajaId) {
        this.conflict(res, 'No hay ninguna sesión de caja abierta.');
        return;
      }

      const parsed = this.parsearBodySalida(req.body as Record<string, unknown>);
      if ('error' in parsed) {
        res.status(parsed.status).json({ success: false, message: parsed.error });
        return;
      }

      const usuarioId = (req as Request & { user?: { id: number } }).user?.id ?? 0;

      const resultado = await this.registrarGasto.execute({
        ...parsed,
        usuarioId,
        sesionCajaId,
      });

      this.created(res, resultado);
    } catch (err) {
      if (err instanceof CajaRequeridaError) {
        this.conflict(res, err.message);
      } else if (err instanceof MontoInvalidoError || err instanceof ConceptoVacioError) {
        res.status(422).json({ success: false, message: (err as Error).message });
      } else {
        this.serverError(res, err);
      }
    }
  };

  // ── GET /api/gastos/resumen ──────────────────────────────────
  resumen = async (req: Request, res: Response): Promise<void> => {
    try {
      const desde = typeof req.query.desde === 'string' ? req.query.desde : hoy();
      const hasta = typeof req.query.hasta === 'string' ? req.query.hasta : hoy();

      if (!esFechaValida(desde) || !esFechaValida(hasta)) {
        this.badRequest(res, 'Las fechas deben tener formato YYYY-MM-DD');
        return;
      }

      const resultado = await this.obtenerResumen.execute({ desde, hasta });
      this.ok(res, resultado);
    } catch (err) {
      this.serverError(res, err);
    }
  };

  // ── GET /api/gastos/ganancia ─────────────────────────────────
  ganancia = async (req: Request, res: Response): Promise<void> => {
    try {
      const fecha = typeof req.query.fecha === 'string' ? req.query.fecha : hoy();

      if (!esFechaValida(fecha)) {
        this.badRequest(res, 'La fecha debe tener formato YYYY-MM-DD');
        return;
      }

      const resultado = await this.obtenerGanancia.execute({ fecha });
      this.ok(res, resultado);
    } catch (err) {
      this.serverError(res, err);
    }
  };
}
