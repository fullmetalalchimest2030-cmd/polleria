import { Router } from 'express';
import { Pool } from 'pg';
import { SesionCajaRepositoryPg } from './SesionCajaRepositoryPg';
import { AbrirCajaUseCase } from '../application/usecases/AbrirCajaUseCase';
import { ObtenerSaldoCajaUseCase } from '../application/usecases/ObtenerSaldoCajaUseCase';
import { CerrarCajaUseCase } from '../application/usecases/CerrarCajaUseCase';
import { ObtenerResumenCajaUseCase } from '../application/usecases/ObtenerResumenCajaUseCase';
import { ObtenerHistorialCajaUseCase } from '../application/usecases/ObtenerHistorialCajaUseCase';
import { CajaController } from './CajaController';
import { requireAuth } from '../../auth/middleware/requireAuth';
import { requireAdmin } from '../../auth/middleware/requireAdmin';

/**
 * Ensambla el módulo Caja: inyecta dependencias y registra rutas.
 * Se llama una sola vez desde main.ts.
 *
 * Rutas registradas:
 *   POST   /api/caja/abrir
 *   GET    /api/caja/saldo
 *   POST   /api/caja/cerrar
 *   GET    /api/caja/resumen/:sesion_id
 *   GET    /api/caja/historial
 */
export function buildCajaRouter(pool: Pool): Router {
  const router = Router();

  // Wiring (composición de dependencias)
  const repo = new SesionCajaRepositoryPg(pool);
  const controller = new CajaController(
    new AbrirCajaUseCase(repo),
    new ObtenerSaldoCajaUseCase(repo),
    new CerrarCajaUseCase(repo),
    new ObtenerResumenCajaUseCase(repo),
    new ObtenerHistorialCajaUseCase(repo),
  );

  // Rutas — todas requieren auth; historial solo admin
  router.post('/abrir',              requireAuth, controller.abrir);
  router.get('/saldo',               requireAuth, controller.saldo);
  router.post('/cerrar',             requireAuth, controller.cerrar);
  router.get('/resumen/:sesion_id',  requireAuth, controller.resumen);
  router.get('/historial',           requireAuth, requireAdmin, controller.historial);

  return router;
}
