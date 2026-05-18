import { MetodoPago } from '../../domain/MetodoPago';

/** Un ítem del desglose por método de pago */
export interface MetodoPagoResumenDto {
  metodoPago: MetodoPago;
  cantidadVentas: number;
  totalIngresado: number;
}

/** Respuesta de GET /api/pagos/resumen */
export interface ResumenPagosResponseDto {
  fecha: string;
  metodos: MetodoPagoResumenDto[];
}
