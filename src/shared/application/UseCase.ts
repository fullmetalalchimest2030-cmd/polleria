/**
 * Generic Use Case interface.
 * Every application use case must implement this contract.
 */
export interface UseCase<Input, Output> {
  execute(input: Input): Promise<Output>;
}
