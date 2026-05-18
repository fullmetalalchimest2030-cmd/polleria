import { Router } from 'express';
import { Pool } from 'pg';
import { VentaRepositoryPg } from './VentaRepositoryPg';
import { ObtenerEstadoCajaUseCase } from '../application/usecases/ObtenerEstadoCajaUseCase';
import { ObtenerMenuUseCase } from '../application/usecases/ObtenerMenuUseCase';
import { ConfirmarVentaUseCase } from '../application/usecases/ConfirmarVentaUseCase';
import { ObtenerTicketUseCase } from '../application/usecases/ObtenerTicketUseCase';
import { AnularVentaUseCase } from '../application/usecases/AnularVentaUseCase';
import { ObtenerHistorialVentasUseCase } from '../application/usecases/ObtenerHistorialVentasUseCase';
import { VentasController } from './VentasController';
import { requireAuth } from '../../auth/middleware/requireAuth';
import { requireAdmin } from '../../auth/middleware/requireAdmin';

/**
 * Ensambla el módulo Ventas e inyecta dependencias.
 *
 * Devuelve tres routers porque los endpoints viven en prefijos distintos:
 *   /api/caja/estado  → guard del POS (se monta sobre el router de caja)
 *   /api/platos       → menú del POS
 *   /api/ventas       → operaciones de venta
 *
 * Rutas registradas:
 *   GET  /api/caja/estado          → RF-01.5
 *   GET  /api/platos               → RF-01.1+01.2
 *   GET  /api/ventas               → RF-01.8
 *   POST /api/ventas               → RF-01.1→01.4
 *   GET  /api/ventas/:id/ticket    → RF-01.6
 *   POST /api/ventas/:id/anular    → RF-01.7
 */
export function buildVentasRouters(pool: Pool): {
  cajaEstadoRouter: Router;
  platosRouter: Router;
  ventasRouter: Router;
} {
  const repo = new VentaRepositoryPg(pool);
  const controller = new VentasController(
    new ObtenerEstadoCajaUseCase(repo),
    new ObtenerMenuUseCase(repo),
    new ConfirmarVentaUseCase(repo),
    new ObtenerTicketUseCase(repo),
    new AnularVentaUseCase(repo),
    new ObtenerHistorialVentasUseCase(repo),
  );

  // GET /api/caja/estado — [A] guard del POS
  const cajaEstadoRouter = Router();
  cajaEstadoRouter.get('/estado', requireAuth, controller.cajaEstado);

  // GET /api/platos — [A]
  const platosRouter = Router();
  platosRouter.get('/', requireAuth, controller.platos);

  // /api/ventas — [A] todas, [A+R] anular
  const ventasRouter = Router();
  ventasRouter.get('/',              requireAuth, controller.listar);
  ventasRouter.post('/',             requireAuth, controller.confirmar);
  ventasRouter.get('/:id/ticket',    requireAuth, controller.obtenerTicket);
  ventasRouter.post('/:id/anular',   requireAuth, requireAdmin, controller.anular);

  return { cajaEstadoRouter, platosRouter, ventasRouter };
}
