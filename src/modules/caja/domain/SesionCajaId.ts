import { ValueObject } from '../../../shared/domain/ValueObject';

interface SesionCajaIdProps extends Record<string, unknown> {
  value: number;
}

export class SesionCajaId extends ValueObject<SesionCajaIdProps> {
  constructor(value: number) {
    if (!Number.isInteger(value) || value <= 0) {
      throw new Error(`SesionCajaId inválido: ${value}`);
    }
    super({ value });
  }

  get value(): number {
    return this.props.value;
  }

  toString(): string {
    return String(this.props.value);
  }
}
