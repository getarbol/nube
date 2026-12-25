/**
 * How a call is seen: the name and attributes of its span, how it ended and its line under `vp dev`. A request is a
 * call, and so are each tool an MCP request calls and each task. Whatever is said of one is a constant name, an id or
 * a code: never a path requested, an input or an output.
 */
import type { ErrorCatalog, Failure } from '../errors/errors';
import type { Result } from '../errors/result';
import { refusalReason } from '../identity/admission';
import { annotateSpan, inSpan, showFinished } from './telemetry';
import type { SpanAttributes } from './telemetry';

/** What is known of a call, which grows while it is admitted. */
export interface ObservedCall {
  /** Its span's name: `POST /api/v1/notes/{noteId}`, `tools/call <tool>` or `task <operation>`. */
  name?: string;
  /** What received it: an operation over HTTP or MCP, or a route outside a version. */
  surface: 'http' | 'mcp' | 'route';
  /** The id of the request that made it. */
  requestId: string;
  /** The operation it runs. */
  operation?: string;
  /** The verified caller's organization. */
  organizationId?: string;
}

/**
 * How a call ended: a failure by its code, or by the status alone when the answer is no problem of Nube's. `reason` is why
 * a credential was refused, which its caller never learns.
 */
export type CallOutcome =
  | { ok: true }
  | { ok: false; status: number; code?: string; reason?: string | undefined };

/** How a call ended, by what it answered. */
export const outcomeOf = (errors: Pick<ErrorCatalog, 'status'>, answer: Result<unknown, Failure>) => {
  if (answer.ok) {
    return { ok: true as const };
  }
  const { code } = answer.error;
  const reason = refusalReason(answer.error);
  return { ok: false as const, code, status: errors.status(code), ...(reason ? { reason } : {}) };
};

/** What a call's span says it is. */
const attributesOf = (service: string, call: ObservedCall): SpanAttributes => ({
  'service.name': service,
  'operation.name': call.operation,
  'nube.surface': call.surface,
  'organization.id': call.organizationId,
  'request.id': call.requestId,
});

/** Says on the active span how its call ended. A failure of the server's own marks it as an error; a refusal does not. */
const annotateOutcome = (outcome: CallOutcome): void => {
  if (outcome.ok) {
    annotateSpan({ attributes: { 'nube.outcome': 'success' } });
    return;
  }
  const failure = outcome.code ?? String(outcome.status);
  annotateSpan({
    attributes: { 'nube.outcome': 'failure', 'error.type': failure, 'nube.reason': outcome.reason },
    ...(outcome.status >= 500 ? { error: failure } : {}),
  });
};

/** How a line says that a call failed: `404 NOTE_NOT_FOUND`, `401 UNAUTHORIZED (aud)`, or its status alone. */
const failedWith = ({ status, code, reason }: Exclude<CallOutcome, { ok: true }>): string =>
  [status, code, reason && `(${reason})`].filter(Boolean).join(' ');

/** Under `vp dev`, a call's line: `POST /api/v1/notes  ok  12 ms`, `tools/call get_note  404 NOT_FOUND  3 ms`. */
const showEnded = (name: string, outcome: CallOutcome, startedAt: number): void => {
  showFinished(name, outcome.ok ? 'ok' : failedWith(outcome), startedAt);
};

/** Runs a call in a span of its own, which says what it is and how it ended. Under `vp dev` it has a line too. */
export const observeCall = async <Answer>(
  service: string,
  call: ObservedCall & { name: string },
  work: () => Promise<Answer>,
  outcome: (answer: Answer) => CallOutcome
): Promise<Answer> => {
  const startedAt = performance.now();
  const observed = async () => {
    const answer = await work();
    const ended = outcome(answer);
    annotateOutcome(ended);
    showEnded(call.name, ended, startedAt);
    return answer;
  };
  return await inSpan(call.name, observed, attributesOf(service, call));
};

/** One request while it is answered: its invocation's span says what is known of it, then how it ended. */
export interface ObservedRequest {
  /** Adds what is now known: the route it reached, its operation, its caller's organization. */
  learn: (known: Partial<ObservedCall>) => void;
  /** Runs one of the calls it carries, as an MCP request does, and takes the call's name. */
  carry: <Answer>(
    call: { name: string; operation: string },
    work: () => Promise<Answer>,
    outcome: (answer: Answer) => CallOutcome
  ) => Promise<Answer>;
  /** Says how it ended. */
  end: (outcome: CallOutcome) => void;
  /** Says how it ended by its response, for one no operation answered. */
  answered: (response: Response) => void;
}

/** Observes a request from its arrival. `requested` is its method and path, which only its line under `vp dev` shows. */
export const observeRequest = (
  service: string,
  { requestId, requested, startedAt }: { requestId: string; requested: string; startedAt: number }
): ObservedRequest => {
  let known: ObservedCall = { surface: 'http', requestId };
  let ended: CallOutcome | undefined;
  const learn: ObservedRequest['learn'] = (learned) => {
    known = { ...known, ...learned };
    const { name } = known;
    annotateSpan({ ...(name ? { name } : {}), attributes: attributesOf(service, known) });
  };
  /** Of several calls, one that failed decides: a request never reads as a success beside a failure. */
  const settle = (outcome: CallOutcome) => {
    ended = ended && !ended.ok ? ended : outcome;
    annotateOutcome(ended);
  };
  const end: ObservedRequest['end'] = (outcome) => {
    settle(outcome);
    showEnded(known.name ?? requested, outcome, startedAt);
  };
  const carry: ObservedRequest['carry'] = async (call, work, outcome) => {
    learn(call);
    const answer = await observeCall(service, { ...known, ...call }, work, outcome);
    settle(outcome(answer));
    return answer;
  };
  const answered: ObservedRequest['answered'] = ({ status }) => {
    if (ended) {
      return;
    }
    if (status >= 400) {
      end({ ok: false, status });
    } else if (known.surface === 'mcp') {
      // Each tool it calls has a line of its own, and a client that only lists them needs none.
      annotateOutcome({ ok: true });
    } else {
      end({ ok: true });
    }
  };
  learn({});
  return { learn, carry, end, answered };
};
