import { ValueObject } from './ValueObject';
import { randomUUID } from 'crypto';

interface UniqueIdProps extends Record<string, unknown> {
  value: string;
}

/**
 * Value Object representing a unique identifier (UUID).
 */
export class UniqueId extends ValueObject<UniqueIdProps> {
  constructor(id?: string) {
    super({ value: id ?? randomUUID() });
  }

  get value(): string {
    return this.props.value;
  }

  toString(): string {
    return this.props.value;
  }
}
