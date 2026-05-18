/**
 * Tipos del dominio Gastos.
 * D-08: egresos y gastos comparten la tabla salidas_caja;
 * el tipo es el discriminador de negocio.
 */
export type TipoSalida = 'egreso' | 'gasto';
export type MetodoPago = 'efectivo' | 'yape' | 'transferencia';

export interface SalidaProps {
  sesionCajaId: number;
  usuarioId: number;
  tipo: TipoSalida;
  concepto: string;
  monto: number;
  metodoPago: MetodoPago;
}

/**
 * Entidad Salida (egreso u gasto operativo).
 * No extiende AggregateRoot porque no emite domain events propios;
 * es una entidad simple de registro.
 *
 * RN-6: los gastos reducen la ganancia neta; los egresos no.
 *       Esa distinción la aplica el use case al elegir el tipo.
 */
export class Salida {
  private constructor(
    readonly id: number | null,
    readonly props: SalidaProps,
  ) {}

  static crear(props: SalidaProps): Salida {
    if (props.monto <= 0) {
      throw new Error('El monto debe ser mayor a cero');
    }
    if (!props.concepto || props.concepto.trim().length === 0) {
      throw new Error('El concepto no puede estar vacío');
    }
    return new Salida(null, props);
  }

  static reconstituir(id: number, props: SalidaProps): Salida {
    return new Salida(id, props);
  }

  get tipo(): TipoSalida {
    return this.props.tipo;
  }

  get afectaCaja(): boolean {
    return this.props.metodoPago === 'efectivo';
  }

  /** RN-6: solo los gastos se deducen de la ganancia neta */
  get afectaGanancia(): boolean {
    return this.props.tipo === 'gasto';
  }
}
