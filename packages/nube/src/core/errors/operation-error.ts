/** The exception that ends a call with an error of the catalog. */
import type { Failure } from './errors';

/** The error each failure was thrown with, which is logged and no caller learns of. */
const thrownErrors = new WeakMap<Failure, OperationError>();
/** The error a failure was thrown with, or undefined for one that was answered with `err()`. */
export const findThrownError = (failure: Failure): OperationError | undefined => thrownErrors.get(failure);

/** How long a caller waits, which goes with an error that declares a `retryAfter`. */
export interface FailureWait {
  /**
   * The seconds that are really left, such as what remains of a pause. The answer says them in `Retry-After`;
   * without them, it says those that the error declares.
   */
  retryAfter?: number | undefined;
}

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
  /** The seconds that are left before the same request may succeed, when whoever threw it said them. */
  readonly retryAfter: number | undefined;
  constructor(
    failure: Failure & {
      /** The code `code` then has. */
      code: Code;
    },
    /** What the log says of it, which no caller learns of. */
    {
      message = failure.code,
      retryAfter,
      ...options
    }: ErrorOptions &
      FailureWait & {
        /** What the log shows instead of the code. */
        message?: string;
      } = {},
  ) {
    super(message, options);
    this.name = 'OperationError';
    this.code = failure.code;
    this.failure = failure;
    this.retryAfter = retryAfter;
    thrownErrors.set(failure, this);
  }
}
