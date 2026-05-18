import { Request, Response } from 'express';
import { BaseController } from '../../../shared/infrastructure/http/BaseController';
import { AbrirCajaUseCase } from '../application/usecases/AbrirCajaUseCase';
import { ObtenerSaldoCajaUseCase } from '../application/usecases/ObtenerSaldoCajaUseCase';
import { CerrarCajaUseCase } from '../application/usecases/CerrarCajaUseCase';
import { ObtenerResumenCajaUseCase } from '../application/usecases/ObtenerResumenCajaUseCase';
import { ObtenerHistorialCajaUseCase } from '../application/usecases/ObtenerHistorialCajaUseCase';
import { CajaYaAbiertaError, CajaNoAbiertaError, SesionCajaNoEncontradaError } from '../domain/errors/CajaErrors';

export class CajaController extends BaseController {
  constructor(
    private readonly abrirCaja: AbrirCajaUseCase,
    private readonly obtenerSaldo: ObtenerSaldoCajaUseCase,
    private readonly cerrarCaja: CerrarCajaUseCase,
    private readonly obtenerResumen: ObtenerResumenCajaUseCase,
    private readonly obtenerHistorial: ObtenerHistorialCajaUseCase,
  ) {
    super();
  }

  // Requerido por BaseController; no se usa directamente
  async execute(_req: Request, _res: Response): Promise<void> {}

  // ── POST /api/caja/abrir ─────────────────────────────────────
  abrir = async (req: Request, res: Response): Promise<void> => {
    try {
      const { monto_inicial } = req.body as { monto_inicial: unknown };

      if (typeof monto_inicial !== 'number') {
        this.badRequest(res, 'monto_inicial debe ser un número');
        return;
      }
      if (monto_inicial < 0) {
        res.status(422).json({ success: false, message: 'monto_inicial no puede ser negativo' });
        return;
      }

      // El usuario autenticado viene del middleware de auth (req.user)
      const usuarioId = (req as Request & { user?: { id: number } }).user?.id ?? 0;

      const resultado = await this.abrirCaja.execute({ montoInicial: monto_inicial, usuarioId });
      this.created(res, resultado);
    } catch (err) {
      if (err instanceof CajaYaAbiertaError) {
        this.conflict(res, err.message);
      } else {
        this.serverError(res, err);
      }
    }
  };

  // ── GET /api/caja/saldo ──────────────────────────────────────
  saldo = async (_req: Request, res: Response): Promise<void> => {
    try {
      const resultado = await this.obtenerSaldo.execute();
      this.ok(res, resultado);
    } catch (err) {
      if (err instanceof CajaNoAbiertaError) {
        this.conflict(res, err.message);
      } else {
        this.serverError(res, err);
      }
    }
  };

  // ── POST /api/caja/cerrar ────────────────────────────────────
  cerrar = async (req: Request, res: Response): Promise<void> => {
    try {
      const { monto_real } = req.body as { monto_real: unknown };

      if (typeof monto_real !== 'number') {
        this.badRequest(res, 'monto_real debe ser un número');
        return;
      }

      const resultado = await this.cerrarCaja.execute({ montoReal: monto_real });
      this.ok(res, resultado);
    } catch (err) {
      if (err instanceof CajaNoAbiertaError) {
        this.conflict(res, err.message);
      } else {
        this.serverError(res, err);
      }
    }
  };

  // ── GET /api/caja/resumen/:sesion_id ─────────────────────────
  resumen = async (req: Request, res: Response): Promise<void> => {
    try {
      const sesionId = parseInt(req.params.sesion_id, 10);
      if (isNaN(sesionId) || sesionId <= 0) {
        this.badRequest(res, 'sesion_id debe ser un número entero positivo');
        return;
      }

      const resultado = await this.obtenerResumen.execute({ sesionId });
      this.ok(res, resultado);
    } catch (err) {
      if (err instanceof SesionCajaNoEncontradaError) {
        this.notFound(res, err.message);
      } else {
        this.serverError(res, err);
      }
    }
  };

  // ── GET /api/caja/historial ──────────────────────────────────
  historial = async (req: Request, res: Response): Promise<void> => {
    try {
      // BACKEND-01: solo admin (validado por middleware de rol)
      const user = (req as Request & { user?: { rol: string } }).user;
      if (!user || user.rol !== 'admin') {
        this.forbidden(res, 'Solo el administrador puede ver el historial de caja');
        return;
      }

      const resultado = await this.obtenerHistorial.execute();
      this.ok(res, resultado);
    } catch (err) {
      this.serverError(res, err);
    }
  };
}
