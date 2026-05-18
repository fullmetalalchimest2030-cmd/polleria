import { Request, Response } from 'express';
import { Pool } from 'pg';
import { BaseController } from '../../../shared/infrastructure/http/BaseController';
import { ListarProductosUseCase } from '../application/usecases/ListarProductosUseCase';
import { CrearProductoUseCase } from '../application/usecases/CrearProductoUseCase';
import { EditarProductoUseCase } from '../application/usecases/EditarProductoUseCase';
import { ConvertirPollosUseCase } from '../application/usecases/ConvertirPollosUseCase';
import { RegistrarCompraUseCase } from '../application/usecases/RegistrarCompraUseCase';
import { RegistrarMermaUseCase } from '../application/usecases/RegistrarMermaUseCase';
import { ObtenerKardexUseCase } from '../application/usecases/ObtenerKardexUseCase';
import { ObtenerAlertasUseCase } from '../application/usecases/ObtenerAlertasUseCase';
import {
  ProductoNoEncontradoError,
  StockInsuficienteError,
  CantidadInvalidaError,
  FechaVencimientoRequeridaError,
  CajaRequeridaParaCompraError,
  MermaSuperaStockError,
} from '../domain/errors/InventarioErrors';
import { CategoriaProducto, UnidadProducto } from '../domain/Producto';

const CATEGORIAS_VALIDAS: CategoriaProducto[] = [
  'pollo_entero', 'presa', 'papa', 'verdura', 'crema', 'gaseosa', 'aceite', 'otro',
];
const UNIDADES_VALIDAS: UnidadProducto[] = ['und', 'kg', 'lt', 'por'];
const METODOS_PAGO_VALIDOS = ['efectivo', 'yape', 'transferencia'] as const;
const MOTIVOS_MERMA_VALIDOS = ['vencimiento', 'deterioro', 'error'] as const;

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

type AuthRequest = Request & { user?: { id: number; rol: string } };

export class InventarioController extends BaseController {
  constructor(
    private readonly listarProductos: ListarProductosUseCase,
    private readonly crearProducto: CrearProductoUseCase,
    private readonly editarProducto: EditarProductoUseCase,
    private readonly convertirPollos: ConvertirPollosUseCase,
    private readonly registrarCompra: RegistrarCompraUseCase,
    private readonly registrarMerma: RegistrarMermaUseCase,
    private readonly obtenerKardex: ObtenerKardexUseCase,
    private readonly obtenerAlertas: ObtenerAlertasUseCase,
    private readonly pool: Pool,
  ) {
    super();
  }

  async execute(_req: Request, _res: Response): Promise<void> {}

  // ── Helpers ──────────────────────────────────────────────────

  private async getSesionAbierta(): Promise<number | null> {
    const { rows } = await this.pool.query<{ id: number }>(
      `SELECT id FROM sesiones_caja WHERE estado = 'abierta' LIMIT 1`,
    );
    return rows.length > 0 ? rows[0].id : null;
  }

  private handleError(res: Response, err: unknown): void {
    if (err instanceof ProductoNoEncontradoError) {
      this.notFound(res, (err as Error).message);
    } else if (err instanceof StockInsuficienteError || err instanceof MermaSuperaStockError) {
      this.conflict(res, (err as Error).message);
    } else if (
      err instanceof CantidadInvalidaError ||
      err instanceof FechaVencimientoRequeridaError
    ) {
      res.status(422).json({ success: false, message: (err as Error).message });
    } else if (err instanceof CajaRequeridaParaCompraError) {
      this.conflict(res, (err as Error).message);
    } else {
      this.serverError(res, err);
    }
  }

  // ── GET /api/productos ───────────────────────────────────────
  listar = async (req: Request, res: Response): Promise<void> => {
    try {
      const categoria = typeof req.query.categoria === 'string'
        ? req.query.categoria
        : undefined;

      if (categoria && !CATEGORIAS_VALIDAS.includes(categoria as CategoriaProducto)) {
        this.badRequest(res, `Categoría inválida. Válidas: ${CATEGORIAS_VALIDAS.join(', ')}`);
        return;
      }

      const resultado = await this.listarProductos.execute({ categoria });
      this.ok(res, resultado);
    } catch (err) {
      this.serverError(res, err);
    }
  };

  // ── POST /api/productos ──────────────────────────────────────
  crear = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      if (req.user?.rol !== 'admin') {
        this.forbidden(res, 'Solo el administrador puede crear productos');
        return;
      }

      const { nombre, categoria, unidad, stock_inicial, stock_minimo, costo_unitario } =
        req.body as Record<string, unknown>;

      if (!nombre || typeof nombre !== 'string') {
        res.status(422).json({ success: false, message: 'nombre es requerido' });
        return;
      }
      if (!CATEGORIAS_VALIDAS.includes(categoria as CategoriaProducto)) {
        res.status(422).json({ success: false, message: `categoria inválida` });
        return;
      }
      if (!UNIDADES_VALIDAS.includes(unidad as UnidadProducto)) {
        res.status(422).json({ success: false, message: `unidad inválida` });
        return;
      }

      const resultado = await this.crearProducto.execute({
        nombre: nombre as string,
        categoria: categoria as CategoriaProducto,
        unidad: unidad as UnidadProducto,
        stockInicial: Number(stock_inicial ?? 0),
        stockMinimo: Number(stock_minimo ?? 0),
        costoUnitario: Number(costo_unitario ?? 0),
      });

      this.created(res, resultado);
    } catch (err) {
      this.handleError(res, err);
    }
  };

  // ── PATCH /api/productos/:id ─────────────────────────────────
  editar = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      if (req.user?.rol !== 'admin') {
        this.forbidden(res, 'Solo el administrador puede editar productos');
        return;
      }

      const id = parseInt(req.params.id, 10);
      if (isNaN(id) || id <= 0) {
        this.badRequest(res, 'id debe ser un número entero positivo');
        return;
      }

      const { nombre, unidad, stock_minimo, costo_unitario } =
        req.body as Record<string, unknown>;

      if (!nombre || typeof nombre !== 'string') {
        res.status(422).json({ success: false, message: 'nombre es requerido' });
        return;
      }

      const resultado = await this.editarProducto.execute({
        id,
        nombre: nombre as string,
        unidad: (unidad as string) ?? 'und',
        stockMinimo: Number(stock_minimo ?? 0),
        costoUnitario: Number(costo_unitario ?? 0),
      });

      this.ok(res, resultado);
    } catch (err) {
      this.handleError(res, err);
    }
  };

  // ── POST /api/inventario/conversion ─────────────────────────
  conversion = async (req: Request, res: Response): Promise<void> => {
    try {
      const { cantidad_pollos } = req.body as { cantidad_pollos: unknown };

      if (typeof cantidad_pollos !== 'number' || cantidad_pollos <= 0) {
        res.status(422).json({ success: false, message: 'cantidad_pollos debe ser un número entero mayor a cero' });
        return;
      }

      const resultado = await this.convertirPollos.execute({
        cantidadPollos: cantidad_pollos,
      });

      this.ok(res, resultado);
    } catch (err) {
      this.handleError(res, err);
    }
  };

  // ── POST /api/inventario/compras ─────────────────────────────
  compra = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const sesionCajaId = await this.getSesionAbierta();
      if (!sesionCajaId) {
        this.conflict(res, 'No hay ninguna sesión de caja abierta.');
        return;
      }

      const { producto_id, cantidad, monto_total, metodo_pago, concepto, fecha_vencimiento } =
        req.body as Record<string, unknown>;

      if (!producto_id || typeof producto_id !== 'number') {
        res.status(422).json({ success: false, message: 'producto_id es requerido' });
        return;
      }
      if (!cantidad || typeof cantidad !== 'number' || cantidad <= 0) {
        res.status(422).json({ success: false, message: 'cantidad debe ser mayor a cero' });
        return;
      }
      if (!monto_total || typeof monto_total !== 'number' || monto_total <= 0) {
        res.status(422).json({ success: false, message: 'monto_total debe ser mayor a cero' });
        return;
      }
      if (!METODOS_PAGO_VALIDOS.includes(metodo_pago as typeof METODOS_PAGO_VALIDOS[number])) {
        res.status(422).json({ success: false, message: 'metodo_pago inválido' });
        return;
      }

      const resultado = await this.registrarCompra.execute({
        productoId: producto_id as number,
        cantidad: cantidad as number,
        montoTotal: monto_total as number,
        metodoPago: metodo_pago as 'efectivo' | 'yape' | 'transferencia',
        concepto: (concepto as string) ?? 'Compra de insumo',
        fechaVencimiento: fecha_vencimiento as string | undefined,
        usuarioId: req.user?.id ?? 0,
        sesionCajaId,
      });

      this.created(res, resultado);
    } catch (err) {
      this.handleError(res, err);
    }
  };

  // ── POST /api/inventario/mermas ──────────────────────────────
  merma = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      if (req.user?.rol !== 'admin') {
        this.forbidden(res, 'Solo el administrador puede registrar mermas');
        return;
      }

      const { producto_id, cantidad, motivo } = req.body as Record<string, unknown>;

      if (!producto_id || typeof producto_id !== 'number') {
        res.status(422).json({ success: false, message: 'producto_id es requerido' });
        return;
      }
      if (!cantidad || typeof cantidad !== 'number' || cantidad <= 0) {
        res.status(422).json({ success: false, message: 'cantidad debe ser mayor a cero' });
        return;
      }
      if (!MOTIVOS_MERMA_VALIDOS.includes(motivo as typeof MOTIVOS_MERMA_VALIDOS[number])) {
        res.status(422).json({
          success: false,
          message: `motivo inválido. Válidos: ${MOTIVOS_MERMA_VALIDOS.join(', ')}`,
        });
        return;
      }

      const resultado = await this.registrarMerma.execute({
        productoId: producto_id as number,
        cantidad: cantidad as number,
        motivo: motivo as 'vencimiento' | 'deterioro' | 'error',
        usuarioId: req.user?.id ?? 0,
      });

      this.created(res, resultado);
    } catch (err) {
      this.handleError(res, err);
    }
  };

  // ── GET /api/productos/:id/kardex ────────────────────────────
  kardex = async (req: Request, res: Response): Promise<void> => {
    try {
      const productoId = parseInt(req.params.id, 10);
      if (isNaN(productoId) || productoId <= 0) {
        this.badRequest(res, 'id debe ser un número entero positivo');
        return;
      }

      const desde = typeof req.query.desde === 'string' ? req.query.desde : fechaHace7Dias();
      const hasta = typeof req.query.hasta === 'string' ? req.query.hasta : hoy();

      if (!esFechaValida(desde) || !esFechaValida(hasta)) {
        this.badRequest(res, 'Las fechas deben tener formato YYYY-MM-DD');
        return;
      }

      const resultado = await this.obtenerKardex.execute({ productoId, desde, hasta });
      this.ok(res, resultado);
    } catch (err) {
      this.handleError(res, err);
    }
  };

  // ── GET /api/inventario/alertas ──────────────────────────────
  alertas = async (_req: Request, res: Response): Promise<void> => {
    try {
      const resultado = await this.obtenerAlertas.execute();
      this.ok(res, resultado);
    } catch (err) {
      this.serverError(res, err);
    }
  };
}
