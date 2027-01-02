/** The exception that ends a call with an error of the catalog. */
import type { Failure } from './errors';

/** The error each failure was thrown with, which is logged and no caller learns of. */
const thrownWith = new WeakMap<Failure, Error>();
/** The error a failure was thrown with, or undefined for one that was answered with `err()`. */
export const errorThrownWith = (failure: Failure): Error | undefined => thrownWith.get(failure);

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
    /** What the log says of it, which no caller learns of. */
    {
      message = failure.code,
      ...options
    }: ErrorOptions & {
      /** What the log shows instead of the code. */
      message?: string;
    } = {},
  ) {
    super(message, options);
    this.name = 'OperationError';
    this.code = failure.code;
    this.failure = failure;
    thrownWith.set(failure, this);
  }
}
