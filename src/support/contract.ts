import { z } from 'zod';

/** Raised when a payload does not match its contract. Classified as `API_CONTRACT` by the failure classifier. */
export class ContractViolationError extends Error {
  constructor(contractName: string, details: string) {
    super(`Contract violation [${contractName}]:\n${details}`);
    this.name = 'ContractViolationError';
  }
}

/**
 * Validates `payload` against `schema` and returns it typed.
 * Throws a `ContractViolationError` listing every mismatching field, instead of
 * the first `expect` mismatch, so one run shows the full extent of a schema drift.
 */
export function assertContract<T extends z.ZodType>(schema: T, payload: unknown, contractName: string): z.infer<T> {
  const result = schema.safeParse(payload);
  if (!result.success) {
    throw new ContractViolationError(contractName, z.prettifyError(result.error));
  }
  return result.data;
}
