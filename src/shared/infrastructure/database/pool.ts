import { Pool } from 'pg';

/**
 * Pool de conexiones PostgreSQL compartido por toda la aplicación.
 * Se configura una sola vez desde las variables de entorno.
 */
export const pool = new Pool({
  host: process.env.DB_HOST ?? 'localhost',
  port: parseInt(process.env.DB_PORT ?? '5432', 10),
  database: process.env.DB_NAME ?? 'polleria_db',
  user: process.env.DB_USER ?? 'postgres',
  password: process.env.DB_PASSWORD ?? '',
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 2_000,
});

pool.on('error', (err) => {
  console.error('[DB Pool] Error inesperado en cliente inactivo:', err);
});
