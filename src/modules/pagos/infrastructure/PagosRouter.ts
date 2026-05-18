import { Router } from 'express';
import { Pool } from 'pg';
import { PagosRepositoryPg } from './PagosRepositoryPg';
import { ObtenerResumenPagosUseCase } from '../application/usecases/ObtenerResumenPagosUseCase';
import { PagosController } from './PagosController';
import { requireAuth } from '../../auth/middleware/requireAuth';

/**
 * Ensambla el módulo Pagos e inyecta dependencias.
 *
 * Rutas registradas:
 *   GET /api/pagos/resumen   → RF-04.4
 *
 * RF-04.1, RF-04.2, RF-04.3 no tienen endpoint propio (D-07):
 * el método de pago viaja en el body de POST /api/ventas.
 */
export function buildPagosRouter(pool: Pool): Router {
  const router = Router();

  const repo = new PagosRepositoryPg(pool);
  const controller = new PagosController(
    new ObtenerResumenPagosUseCase(repo),
  );

  router.get('/resumen', requireAuth, controller.resumen);

  return router;
}
