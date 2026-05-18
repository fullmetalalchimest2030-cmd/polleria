import { Request, Response } from 'express';
import { BaseController } from '../../../shared/infrastructure/http/BaseController';
import { ObtenerEstadoCajaUseCase } from '../application/usecases/ObtenerEstadoCajaUseCase';
import { ObtenerMenuUseCase } from '../application/usecases/ObtenerMenuUseCase';
import { ConfirmarVentaUseCase } from '../application/usecases/ConfirmarVentaUseCase';
import { ObtenerTicketUseCase } from '../application/usecases/ObtenerTicketUseCase';
import { AnularVentaUseCase } from '../application/usecases/AnularVentaUseCase';
import { ObtenerHistorialVentasUseCase } from '../application/usecases/ObtenerHistorialVentasUseCase';
import {
  CajaNoAbiertaParaVentaError,
  StockInsuficienteParaVentaError,
  PlatoNoEncontradoError,
  VentaNoEncontradaError,
  VentaYaAnuladaError,
  PedidoInvalidoError,
} from '../domain/errors/VentasErrors';
import { MetodoPagoVenta, CanalVenta } from '../domain/Venta';

const METODOS_PAGO: MetodoPagoVenta[] = ['efectivo', 'yape', 'transferencia'];
const CANALES: CanalVenta[] = ['mostrador', 'whatsapp'];
const ESTADOS_VALIDOS = ['activa', 'anulada', 'todas'] as const;

type AuthRequest = Request & { user?: { id: number; rol: string } };

function hoy(): string {
  return new Date().toISOString().slice(0, 10);
}

function esFechaValida(s: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(s);
}

export class VentasController extends BaseController {
  constructor(
    private readonly estadoCaja: ObtenerEstadoCajaUseCase,
    private readonly menu: ObtenerMenuUseCase,
    private readonly confirmarVenta: ConfirmarVentaUseCase,
    private readonly ticket: ObtenerTicketUseCase,
    private readonly anularVenta: AnularVentaUseCase,
    private readonly historial: ObtenerHistorialVentasUseCase,
  ) {
    super();
  }

  async execute(_req: Request, _res: Response): Promise<void> {}

  private handleError(res: Response, err: unknown): void {
    if (err instanceof VentaNoEncontradaError || err instanceof PlatoNoEncontradoError) {
      this.notFound(res, (err as Error).message);
    } else if (
      err instanceof CajaNoAbiertaParaVentaError ||
      err instanceof StockInsuficienteParaVentaError ||
      err instanceof VentaYaAnuladaError
    ) {
      this.conflict(res, (err as Error).message);
    } else if (err instanceof PedidoInvalidoError) {
      res.status(422).json({ success: false, message: (err as Error).message });
    } else {
      this.serverError(res, err);
    }
  }

  // ── GET /api/caja/estado ─────────────────────────────────────
  cajaEstado = async (_req: Request, res: Response): Promise<void> => {
    try {
      const resultado = await this.estadoCaja.execute();
      this.ok(res, resultado);
    } catch (err) {
      this.serverError(res, err);
    }
  };

  // ── GET /api/platos ──────────────────────────────────────────
  platos = async (_req: Request, res: Response): Promise<void> => {
    try {
      const resultado = await this.menu.execute();
      this.ok(res, resultado);
    } catch (err) {
      this.serverError(res, err);
    }
  };

  // ── POST /api/ventas ─────────────────────────────────────────
  confirmar = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { metodo_pago, canal, items } = req.body as Record<string, unknown>;

      if (!METODOS_PAGO.includes(metodo_pago as MetodoPagoVenta)) {
        res.status(422).json({
          success: false,
          message: `metodo_pago inválido. Válidos: ${METODOS_PAGO.join(', ')}`,
        });
        return;
      }
      if (!CANALES.includes(canal as CanalVenta)) {
        res.status(422).json({
          success: false,
          message: `canal inválido. Válidos: ${CANALES.join(', ')}`,
        });
        return;
      }
      if (!Array.isArray(items) || items.length === 0) {
        res.status(422).json({ success: false, message: 'items no puede estar vacío' });
        return;
      }

      const resultado = await this.confirmarVenta.execute({
        metodoPago: metodo_pago as MetodoPagoVenta,
        canal: canal as CanalVenta,
        items: items as Array<{ plato_id: number; cantidad: number }>,
        usuarioId: req.user?.id ?? 0,
      });

      this.created(res, resultado);
    } catch (err) {
      this.handleError(res, err);
    }
  };

  // ── GET /api/ventas/:id/ticket ───────────────────────────────
  obtenerTicket = async (req: Request, res: Response): Promise<void> => {
    try {
      const ventaId = parseInt(req.params.id, 10);
      if (isNaN(ventaId) || ventaId <= 0) {
        this.badRequest(res, 'id debe ser un número entero positivo');
        return;
      }

      const resultado = await this.ticket.execute({ ventaId });
      this.ok(res, resultado);
    } catch (err) {
      this.handleError(res, err);
    }
  };

  // ── POST /api/ventas/:id/anular ──────────────────────────────
  anular = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      // BACKEND-01: solo admin
      if (req.user?.rol !== 'admin') {
        this.forbidden(res, 'Solo el administrador puede anular ventas');
        return;
      }

      const ventaId = parseInt(req.params.id, 10);
      if (isNaN(ventaId) || ventaId <= 0) {
        this.badRequest(res, 'id debe ser un número entero positivo');
        return;
      }

      const resultado = await this.anularVenta.execute({
        ventaId,
        usuarioId: req.user.id,
      });

      this.ok(res, resultado);
    } catch (err) {
      this.handleError(res, err);
    }
  };

  // ── GET /api/ventas ──────────────────────────────────────────
  listar = async (req: Request, res: Response): Promise<void> => {
    try {
      const fecha = typeof req.query.fecha === 'string' ? req.query.fecha : hoy();
      const estado = typeof req.query.estado === 'string' ? req.query.estado : 'todas';

      if (!esFechaValida(fecha)) {
        this.badRequest(res, 'La fecha debe tener formato YYYY-MM-DD');
        return;
      }
      if (!ESTADOS_VALIDOS.includes(estado as typeof ESTADOS_VALIDOS[number])) {
        this.badRequest(res, `estado inválido. Válidos: ${ESTADOS_VALIDOS.join(', ')}`);
        return;
      }

      const resultado = await this.historial.execute({
        fecha,
        estado: estado as 'activa' | 'anulada' | 'todas',
      });

      this.ok(res, resultado);
    } catch (err) {
      this.serverError(res, err);
    }
  };
}
