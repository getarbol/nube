/** The exception that ends a call with an error of the catalog. */
import type { Failure } from './errors';

/**
 * An error of the catalog, which ends the call with its status and code: `throw errors.NOTE_NOT_FOUND()`.
 * Thrown inside a database transaction, it rolls it back. Any other exception is unexpected:
 * `INTERNAL_ERROR`.
 */
export class OperationError<Code extends string = string> extends Error {
  /** The code callers branch on. */
  readonly code: Code;
  /** What the call answers. */
  readonly failure: Failure;
  constructor(
    failure: Failure & {
      /** The code `code` then has. */
      code: Code;
    },
  ) {
    super(failure.code);
    this.name = 'OperationError';
    this.code = failure.code;
    this.failure = failure;
  }
}
