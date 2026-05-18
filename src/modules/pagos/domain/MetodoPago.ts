/**
 * Enum de métodos de pago soportados.
 *
 * D-07: el método de pago no es una entidad separada; se registra
 * como campo en cada venta. Este módulo solo expone el resumen.
 *
 * RN-3: solo 'efectivo' afecta el saldo físico de caja.
 *       Yape y transferencia son ingresos del negocio pero no
 *       mueven el cajón. Esa regla se aplica en el módulo Caja;
 *       aquí solo la documentamos.
 */
export type MetodoPago = 'efectivo' | 'yape' | 'transferencia';

export const METODOS_PAGO: MetodoPago[] = ['efectivo', 'yape', 'transferencia'];

/**
 * RN-3: indica si un método de pago afecta el saldo físico de caja.
 */
export function pagoAfectaCaja(metodo: MetodoPago): boolean {
  return metodo === 'efectivo';
}
