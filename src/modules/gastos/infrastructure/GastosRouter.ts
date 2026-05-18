import { Router } from 'express';
import { Pool } from 'pg';
import { SalidaRepositoryPg } from './SalidaRepositoryPg';
import { RegistrarEgresoUseCase } from '../application/usecases/RegistrarEgresoUseCase';
import { RegistrarGastoUseCase } from '../application/usecases/RegistrarGastoUseCase';
import { ObtenerResumenGastosUseCase } from '../application/usecases/ObtenerResumenGastosUseCase';
import { ObtenerGananciaDiaUseCase } from '../application/usecases/ObtenerGananciaDiaUseCase';
import { GastosController } from './GastosController';
import { requireAuth } from '../../auth/middleware/requireAuth';

/**
 * Ensambla el módulo Gastos/Egresos e inyecta dependencias.
 *
 * Rutas registradas:
 *   POST  /api/egresos           → RF-05.1
 *   POST  /api/gastos            → RF-05.2
 *   GET   /api/gastos/resumen    → RF-05.3
 *   GET   /api/gastos/ganancia   → RF-05.4
 *
 * Nota: /api/egresos y /api/gastos son prefijos distintos,
 * por eso se exportan dos routers y se registran por separado en main.ts.
 */
export function buildGastosRouters(pool: Pool): {
  egresosRouter: Router;
  gastosRouter: Router;
} {
  const repo = new SalidaRepositoryPg(pool);
  const controller = new GastosController(
    new RegistrarEgresoUseCase(repo),
    new RegistrarGastoUseCase(repo),
    new ObtenerResumenGastosUseCase(repo),
    new ObtenerGananciaDiaUseCase(repo),
    pool,
  );

  // Router para /api/egresos — [A]
  const egresosRouter = Router();
  egresosRouter.post('/', requireAuth, controller.egreso);

  // Router para /api/gastos — [A]
  const gastosRouter = Router();
  gastosRouter.post('/',          requireAuth, controller.gasto);
  gastosRouter.get('/resumen',    requireAuth, controller.resumen);
  gastosRouter.get('/ganancia',   requireAuth, controller.ganancia);

  return { egresosRouter, gastosRouter };
}
