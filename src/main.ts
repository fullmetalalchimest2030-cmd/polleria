import 'dotenv/config';
import { HttpServer } from './shared/infrastructure/http/HttpServer';
import { errorHandler } from './shared/infrastructure/http/errorHandler';
import { pool } from './shared/infrastructure/database/pool';
import { buildCajaRouter } from './modules/caja';
import { buildGastosRouters } from './modules/gastos';
import { buildInventarioRouters } from './modules/inventario';
import { buildPagosRouter } from './modules/pagos';
import { buildReportesRouters } from './modules/reportes';
import { buildVentasRouters } from './modules/ventas';
import { buildAuthRouter } from './modules/auth';

const PORT = parseInt(process.env.PORT ?? '3000', 10);

async function bootstrap(): Promise<void> {
  const server = new HttpServer();

  // ── Auth ─────────────────────────────────────────────────────
  server.registerRouter('/api/auth', buildAuthRouter(pool));

  // ── Caja ─────────────────────────────────────────────────────
  server.registerRouter('/api/caja', buildCajaRouter(pool));

  // ── Gastos / Egresos ─────────────────────────────────────────
  const { egresosRouter, gastosRouter } = buildGastosRouters(pool);
  server.registerRouter('/api/egresos', egresosRouter);
  server.registerRouter('/api/gastos',  gastosRouter);

  // ── Inventario / Productos ───────────────────────────────────
  const { productosRouter, inventarioRouter } = buildInventarioRouters(pool);
  server.registerRouter('/api/productos',  productosRouter);
  server.registerRouter('/api/inventario', inventarioRouter);

  // ── Pagos ────────────────────────────────────────────────────
  server.registerRouter('/api/pagos', buildPagosRouter(pool));

  // ── Reportes / Dashboard ─────────────────────────────────────
  const { reportesRouter, dashboardRouter } = buildReportesRouters(pool);
  server.registerRouter('/api/reportes',  reportesRouter);
  server.registerRouter('/api/dashboard', dashboardRouter);

  // ── Ventas / Platos ──────────────────────────────────────────
  const { cajaEstadoRouter, platosRouter, ventasRouter } = buildVentasRouters(pool);
  server.registerRouter('/api/caja',   cajaEstadoRouter); // GET /api/caja/estado
  server.registerRouter('/api/platos', platosRouter);
  server.registerRouter('/api/ventas', ventasRouter);

  // TODO: módulo auth ya registrado arriba

  // Global error handler (debe ir al final)
  server.getApp().use(errorHandler);

  server.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`   Environment: ${process.env.NODE_ENV ?? 'development'}`);
  });
}

bootstrap().catch(console.error);
