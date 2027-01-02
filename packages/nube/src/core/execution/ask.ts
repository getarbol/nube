/**
 * Asks the project's code, or a service it calls, something a call cannot go on without. No answer is never
 * taken for one.
 */
import { standardErrors } from '../errors/errors';
import type { Failure } from '../errors/errors';
import type { Principal } from '../identity/admission';
import type { Claims } from '../identity/principal';
import { untilAborted } from '../internal/wait';
import { inSpan, logFailure } from '../observability/telemetry';
import type { LogFields } from '../observability/telemetry';

/** How long an answer may take before the call fails with `UPSTREAM_TIMEOUT`. */
const ANSWER_TIMEOUT_MILLISECONDS = 3000;

/**
 * Thrown when a question has no answer: execution answers its `failure`, `UPSTREAM_UNAVAILABLE` or
 * `UPSTREAM_TIMEOUT`, whoever asked. Its diagnostics are already written.
 */
export class UnansweredError extends Error {
  /** The failure the call answers. */
  readonly failure: Failure;
  constructor(failure: Failure) {
    super('A question this call depends on was not answered.');
    this.name = 'UnansweredError';
    this.failure = failure;
  }
}

/** The caller of one request, whom the questions are about, and the bindings to ask with. */
export interface AskingCaller<E> {
  readonly principal: Principal;
  /** The claims of the caller's token; empty when admission kept none. */
  readonly claims: Claims;
  readonly env: E;
}

/** One question and how its answer is read. */
export interface Question<T> {
  /** The span the asking runs in, such as `access edit project`. */
  span: string;
  /** The log line a missing answer writes, such as `nube.features.resolve_failed`. */
  event: string;
  /** What that line says of the question: safe metadata, never a claim or an id a caller sent. */
  fields: LogFields;
  /** Asks. The signal aborts at the deadline: `fetch` takes it. */
  ask: (signal: AbortSignal) => unknown;
  /** Whether what came back is an answer. */
  isAnswer: (answer: unknown) => answer is T;
}

/** Whether an answer is a list of texts: slugs, ids or the names of actions. */
export const areTexts = (answer: unknown): answer is readonly string[] =>
  Array.isArray(answer) && answer.every((text) => typeof text === 'string');

/** The answer to a question; a throw, a wrong shape or a late one throws `UnansweredError`. */
export const requireAnswer = async <T>({ span, event, fields, ask, isAnswer }: Question<T>): Promise<T> => {
  const signal = AbortSignal.timeout(ANSWER_TIMEOUT_MILLISECONDS);
  let answer: unknown;
  try {
    answer = await untilAborted(
      inSpan(span, async () => await ask(signal)),
      signal,
    );
  } catch (error) {
    // An answer that outlasts the deadline, or fails because its fetch read the signal, timed out.
    if (signal.aborted) {
      logFailure(event, { ...fields, reason: 'timeout' }, error);
      throw new UnansweredError(standardErrors.upstreamTimeout.create());
    }
    logFailure(event, { ...fields, reason: 'error' }, error);
    throw new UnansweredError(standardErrors.upstreamUnavailable.create());
  }
  if (!isAnswer(answer)) {
    logFailure(event, { ...fields, reason: 'invalid_answer' });
    throw new UnansweredError(standardErrors.upstreamUnavailable.create());
  }
  return answer;
};
