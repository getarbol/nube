/**
 * Results: the explicit outcome of every operation, a success with its value or a failure with its error.
 */
/* oxlint-disable nube/no-generic-name -- `Result` is a term of art here: what an operation returns, in the public API. */
import { Type } from 'typebox';
import type { TLiteral, TObject, TSchema, TUnion } from 'typebox';

import { isRecord } from '../internal/checks';
import type { Failure } from './errors';

/** A successful outcome and its value. Each transport presents it in its own envelope. */
export interface Success<T> {
  /** Always `true`, which marks a success. */
  ok: true;
  /** What the success carries, such as an operation's output. */
  value: T;
}
/** A failed outcome and its error. */
export interface FailureResult<E> {
  /** Always `false`, which marks a failure. */
  ok: false;
  /** What went wrong, usually a catalog failure from `catalog.someFailure.create()`. */
  error: E;
}
/**
 * What an operation returns: a success with its value or a failure with its error. Expected failures are
 * results, never exceptions.
 */
export type Result<T, E> = Success<T> | FailureResult<E>;

/** The schema of a Result: `{ ok: true, value } | { ok: false, error }`. */
export type TResult<O extends TSchema, F extends TSchema> = TUnion<
  [TObject<{ ok: TLiteral<true>; value: O }>, TObject<{ ok: TLiteral<false>; error: F }>]
>;
/** The schema of a Result, from the schemas of its value and its error: `{ ok: true, value } | { ok: false, error }`. */
export const Result = <O extends TSchema, F extends TSchema>(value: O, error: F): TResult<O, F> => {
  const success = Type.Object({ ok: Type.Literal(true), value }, { additionalProperties: false });
  const failure = Type.Object({ ok: Type.Literal(false), error }, { additionalProperties: false });
  return Type.Union([success, failure]);
};
/** A success carrying `value`. */
export const ok = <T>(value: T): Success<T> => ({ ok: true, value });
/** A failure carrying `error`, usually `catalog.someFailure.create()`. */
export const err = <E>(error: E): FailureResult<E> => ({ ok: false, error });

/**
 * Whether an untrusted answer (a Service Binding's, a stored one) is a Nube Result: a success with
 * its value, or a failure with a well-formed error. Anything else is not an answer at all.
 */
export const isResult = (value: unknown): value is Result<unknown, Failure> => {
  if (!isRecord(value)) {
    return false;
  }
  if (value.ok === true) {
    return 'value' in value;
  }
  const { error } = value;
  const isFailure =
    value.ok === false &&
    isRecord(error) &&
    typeof error.code === 'string' &&
    typeof error.message === 'string' &&
    typeof error.retryable === 'boolean' &&
    isRecord(error.data);
  return isFailure;
};
