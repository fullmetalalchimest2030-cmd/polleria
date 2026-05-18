import { Router } from 'express';
import { Pool } from 'pg';
import { ReportesRepositoryPg } from './ReportesRepositoryPg';
import { ObtenerReporteDiaUseCase } from '../application/usecases/ObtenerReporteDiaUseCase';
import { ObtenerProductosVendidosUseCase } from '../application/usecases/ObtenerProductosVendidosUseCase';
import { ObtenerReporteMermasUseCase } from '../application/usecases/ObtenerReporteMermasUseCase';
import { ObtenerDashboardUseCase } from '../application/usecases/ObtenerDashboardUseCase';
import { ReportesController } from './ReportesController';
import { requireAuth } from '../../auth/middleware/requireAuth';
import { requireAdmin } from '../../auth/middleware/requireAdmin';

/**
 * Ensambla el módulo Reportes e inyecta dependencias.
 *
 * Devuelve dos routers porque el dashboard vive en /api/dashboard
 * y los reportes en /api/reportes.
 *
 * Rutas registradas:
 *   GET /api/reportes/dia                  → RF-06.1
 *   GET /api/reportes/productos-vendidos   → RF-06.2
 *   GET /api/reportes/mermas               → RF-06.3 (admin)
 *   GET /api/dashboard                     → Dashboard enriquecido
 */
export function buildReportesRouters(pool: Pool): {
  reportesRouter: Router;
  dashboardRouter: Router;
} {
  const repo = new ReportesRepositoryPg(pool);
  const controller = new ReportesController(
    new ObtenerReporteDiaUseCase(repo),
    new ObtenerProductosVendidosUseCase(repo),
    new ObtenerReporteMermasUseCase(repo),
    new ObtenerDashboardUseCase(repo),
  );

  // [A] reportes generales, [A+R] mermas
  const reportesRouter = Router();
  reportesRouter.get('/dia',                requireAuth, controller.dia);
  reportesRouter.get('/productos-vendidos', requireAuth, controller.productosVendidosHandler);
  reportesRouter.get('/mermas',             requireAuth, requireAdmin, controller.mermas);

  // [A] dashboard
  const dashboardRouter = Router();
  dashboardRouter.get('/', requireAuth, controller.dashboardHandler);

  return { reportesRouter, dashboardRouter };
}
