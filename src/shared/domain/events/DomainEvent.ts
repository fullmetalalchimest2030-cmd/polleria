/**
 * Base interface for all Domain Events.
 */
export interface DomainEvent {
  readonly occurredOn: Date;
  readonly eventName: string;
}
