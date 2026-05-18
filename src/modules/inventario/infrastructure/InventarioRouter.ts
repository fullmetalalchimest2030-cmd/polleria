import { Router } from 'express';
import { Pool } from 'pg';
import { ProductoRepositoryPg } from './ProductoRepositoryPg';
import { ListarProductosUseCase } from '../application/usecases/ListarProductosUseCase';
import { CrearProductoUseCase } from '../application/usecases/CrearProductoUseCase';
import { EditarProductoUseCase } from '../application/usecases/EditarProductoUseCase';
import { ConvertirPollosUseCase } from '../application/usecases/ConvertirPollosUseCase';
import { RegistrarCompraUseCase } from '../application/usecases/RegistrarCompraUseCase';
import { RegistrarMermaUseCase } from '../application/usecases/RegistrarMermaUseCase';
import { ObtenerKardexUseCase } from '../application/usecases/ObtenerKardexUseCase';
import { ObtenerAlertasUseCase } from '../application/usecases/ObtenerAlertasUseCase';
import { InventarioController } from './InventarioController';
import { requireAuth } from '../../auth/middleware/requireAuth';
import { requireAdmin } from '../../auth/middleware/requireAdmin';

/**
 * Ensambla el módulo Inventario e inyecta dependencias.
 *
 * Rutas registradas bajo /api:
 *   GET    /api/productos                    → RF-02.9 (lista con semáforo)
 *   POST   /api/productos                    → RF-02.1 (crear, admin)
 *   PATCH  /api/productos/:id                → RF-02.1 (editar, admin)
 *   GET    /api/productos/:id/kardex         → RF-02.7
 *   POST   /api/inventario/conversion        → RF-02.2 (RN-4)
 *   POST   /api/inventario/compras           → RF-02.5
 *   POST   /api/inventario/mermas            → RF-02.6 (admin)
 *   GET    /api/inventario/alertas           → RF-02.8 + RN-8
 */
export function buildInventarioRouters(pool: Pool): {
  productosRouter: Router;
  inventarioRouter: Router;
} {
  const repo = new ProductoRepositoryPg(pool);
  const controller = new InventarioController(
    new ListarProductosUseCase(repo),
    new CrearProductoUseCase(repo),
    new EditarProductoUseCase(repo),
    new ConvertirPollosUseCase(repo),
    new RegistrarCompraUseCase(repo),
    new RegistrarMermaUseCase(repo),
    new ObtenerKardexUseCase(repo),
    new ObtenerAlertasUseCase(repo),
    pool,
  );

  // Router para /api/productos — [A] listar/kardex, [A+R] crear/editar
  const productosRouter = Router();
  productosRouter.get('/',           requireAuth, controller.listar);
  productosRouter.post('/',          requireAuth, requireAdmin, controller.crear);
  productosRouter.patch('/:id',      requireAuth, requireAdmin, controller.editar);
  productosRouter.get('/:id/kardex', requireAuth, controller.kardex);

  // Router para /api/inventario — [A] conversion/compras/alertas, [A+R] mermas
  const inventarioRouter = Router();
  inventarioRouter.post('/conversion', requireAuth, controller.conversion);
  inventarioRouter.post('/compras',    requireAuth, controller.compra);
  inventarioRouter.post('/mermas',     requireAuth, requireAdmin, controller.merma);
  inventarioRouter.get('/alertas',     requireAuth, controller.alertas);

  return { productosRouter, inventarioRouter };
}
