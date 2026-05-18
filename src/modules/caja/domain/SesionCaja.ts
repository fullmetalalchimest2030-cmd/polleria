import { AggregateRoot } from '../../../shared/domain/AggregateRoot';
import { SesionCajaId } from './SesionCajaId';

export type EstadoCaja = 'abierta' | 'cerrada';

export interface SesionCajaProps {
  usuarioId: number;
  montoInicial: number;
  estado: EstadoCaja;
  fechaApertura: Date;
  fechaCierre?: Date | null;
  montoCierreSistema?: number | null;
  montoCierreReal?: number | null;
  diferencia?: number | null;
}

/**
 * Aggregate Root del módulo Caja.
 * Encapsula las reglas de negocio de una sesión de caja.
 */
export class SesionCaja extends AggregateRoot<SesionCajaId> {
  private props: SesionCajaProps;

  private constructor(id: SesionCajaId, props: SesionCajaProps) {
    super(id);
    this.props = props;
  }

  // ── Factory: crear nueva sesión ──────────────────────────────
  static crear(usuarioId: number, montoInicial: number): SesionCaja {
    if (montoInicial < 0) {
      throw new Error('El monto inicial no puede ser negativo');
    }
    // El id real lo asigna la DB; usamos 0 como placeholder
    return new SesionCaja(new SesionCajaId(1), {
      usuarioId,
      montoInicial,
      estado: 'abierta',
      fechaApertura: new Date(),
    });
  }

  // ── Factory: reconstituir desde persistencia ─────────────────
  static reconstituir(id: number, props: SesionCajaProps): SesionCaja {
    return new SesionCaja(new SesionCajaId(id), props);
  }

  // ── Getters ──────────────────────────────────────────────────
  get sesionId(): SesionCajaId {
    return this._id;
  }

  get usuarioId(): number {
    return this.props.usuarioId;
  }

  get montoInicial(): number {
    return this.props.montoInicial;
  }

  get estado(): EstadoCaja {
    return this.props.estado;
  }

  get fechaApertura(): Date {
    return this.props.fechaApertura;
  }

  get fechaCierre(): Date | null | undefined {
    return this.props.fechaCierre;
  }

  get montoCierreSistema(): number | null | undefined {
    return this.props.montoCierreSistema;
  }

  get montoCierreReal(): number | null | undefined {
    return this.props.montoCierreReal;
  }

  get diferencia(): number | null | undefined {
    return this.props.diferencia;
  }

  // ── Reglas de negocio ────────────────────────────────────────
  estaAbierta(): boolean {
    return this.props.estado === 'abierta';
  }

  /**
   * RN-1: solo se puede cerrar una sesión abierta.
   * La diferencia la calcula el use case (BACKEND).
   */
  cerrar(montoCierreSistema: number, montoCierreReal: number): void {
    if (!this.estaAbierta()) {
      throw new Error('No se puede cerrar una caja que ya está cerrada');
    }
    this.props.estado = 'cerrada';
    this.props.fechaCierre = new Date();
    this.props.montoCierreSistema = montoCierreSistema;
    this.props.montoCierreReal = montoCierreReal;
    this.props.diferencia = montoCierreSistema - montoCierreReal;
  }

  tieneDiferencia(): boolean {
    return this.props.diferencia !== null &&
           this.props.diferencia !== undefined &&
           this.props.diferencia !== 0;
  }
}
