import { Entity } from './Entity';
import { DomainEvent } from './events/DomainEvent';

/**
 * Base class for Aggregate Roots.
 * Holds and dispatches domain events.
 */
export abstract class AggregateRoot<T> extends Entity<T> {
  private _domainEvents: DomainEvent[] = [];

  get domainEvents(): DomainEvent[] {
    return this._domainEvents;
  }

  protected addDomainEvent(event: DomainEvent): void {
    this._domainEvents.push(event);
  }

  clearEvents(): void {
    this._domainEvents = [];
  }
}
