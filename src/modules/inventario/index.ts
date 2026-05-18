// Inventario module — public API
export { buildInventarioRouters } from './infrastructure/InventarioRouter';
export { Producto } from './domain/Producto';
export type { InventarioRepository } from './domain/InventarioRepository';
export type { CategoriaProducto, UnidadProducto, EstadoStock } from './domain/Producto';
