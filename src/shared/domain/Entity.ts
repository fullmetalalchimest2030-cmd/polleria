/**
 * Base class for all Domain Entities.
 * Equality is based on identity (id), not reference.
 */
export abstract class Entity<T> {
  protected readonly _id: T;

  constructor(id: T) {
    this._id = id;
  }

  get id(): T {
    return this._id;
  }

  equals(other?: Entity<T>): boolean {
    if (!other || !(other instanceof Entity)) return false;
    if (this === other) return true;
    return this._id === other._id;
  }
}
