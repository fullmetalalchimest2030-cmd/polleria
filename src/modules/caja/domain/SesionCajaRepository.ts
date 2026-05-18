import { SesionCaja } from './SesionCaja';
import { SaldoActualRow, ResumenCierreRow, HistorialSesionRow } from '../application/dtos/CajaQueryDtos';

/**
 * Contrato del repositorio de Caja.
 * La implementación concreta vive en infrastructure/.
 */
export interface SesionCajaRepository {
  /** Persiste una nueva sesión y devuelve el id asignado por la DB */
  insertar(sesion: SesionCaja): Promise<{ id: number; fechaApertura: Date }>;

  /** Devuelve la sesión actualmente abierta, o null si no hay ninguna */
  obtenerSesionAbierta(): Promise<{ id: number } | null>;

  /** Calcula el saldo en tiempo real de una sesión (RN-3) */
  obtenerSaldo(sesionId: number): Promise<SaldoActualRow | null>;

  /** Persiste el cierre de una sesión */
  cerrar(
    sesionId: number,
    montoCierreSistema: number,
    montoCierreReal: number,
    diferencia: number,
  ): Promise<{ id: number; diferencia: number } | null>;

  /** Resumen completo de una sesión por su ID */
  obtenerResumen(sesionId: number): Promise<ResumenCierreRow | null>;

  /** Historial completo de sesiones (solo admin) */
  obtenerHistorial(): Promise<HistorialSesionRow[]>;
}
