/**
 * Result monad for use case responses.
 * Avoids throwing exceptions across layer boundaries.
 */
export class Result<T> {
  private readonly _isSuccess: boolean;
  private readonly _error?: string;
  private readonly _value?: T;

  private constructor(isSuccess: boolean, value?: T, error?: string) {
    this._isSuccess = isSuccess;
    this._value = value;
    this._error = error;
  }

  get isSuccess(): boolean {
    return this._isSuccess;
  }

  get isFailure(): boolean {
    return !this._isSuccess;
  }

  get value(): T {
    if (!this._isSuccess) throw new Error('Cannot get value of a failed result');
    return this._value as T;
  }

  get error(): string {
    if (this._isSuccess) throw new Error('Cannot get error of a successful result');
    return this._error as string;
  }

  static ok<T>(value?: T): Result<T> {
    return new Result<T>(true, value);
  }

  static fail<T>(error: string): Result<T> {
    return new Result<T>(false, undefined, error);
  }
}
