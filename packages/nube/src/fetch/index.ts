/**
 * `@arbol-ai/nube/fetch`: calls to a service that is not yours. Each one is bounded in time and size, and its
 * answer is checked, so a handler holds what the schema says or an `UpstreamError`.
 */
import type { TSchema } from 'typebox';

import { standardErrors } from '../core/errors/errors';
import { OperationError } from '../core/errors/operation-error';
import { mediaType, readJsonResponse, readRetryAfter } from '../core/http/json';
import { readBodyBytes } from '../core/http/read-body';
import type { HttpBodyFailure, HttpBodyFailureReason } from '../core/http/read-body';
import { hasDotSegment, logged } from '../core/internal/checks';
import { nowMs } from '../core/internal/clock';
import type { ErrorDescription } from '../core/observability/diagnostics';
import { reportUnexpected } from '../core/observability/telemetry';
import { schemaMistake } from '../core/schemas/issues';
import type { StaticDecode } from '../core/schemas/json-schema';
import { checkSchema } from '../core/schemas/validation';

export { publicDestination } from '../core/http/destination';
export { readRetryAfter } from '../core/http/json';

/** How long a call waits and how much it reads, unless the service or the call says otherwise. */
const DEFAULTS = { timeoutMs: 15_000, maxBytes: 4 * 1024 * 1024 };
/** The most of a refusal that is read: its code and its message. */
const MAX_REFUSAL_BYTES = 64 * 1024;

/**
 * Why a service gave nothing usable. `timeout`: no whole answer in time. `unreachable`: the connection
 * failed. `refused`: a status that is no success, or a redirect. `unreadable`: another shape, or too large.
 */
export type UpstreamFault = 'timeout' | 'unreachable' | 'refused' | 'unreadable';

/**
 * What exactly could not be used, which the fault alone does not say: why the answer could not be read;
 * `undeclared`, JSON of another shape than `answer`; or, of a website, `not_admitted`, an address the session
 * may not reach, and `form_redirected`, a form asked for again elsewhere.
 */
export type UpstreamReason = HttpBodyFailureReason | 'undeclared' | 'not_admitted' | 'form_redirected';

/** The methods HTTP lets a client repeat without doing the thing twice. */
const REPEATABLE: ReadonlySet<string> = new Set(['GET', 'PUT', 'DELETE']);

/** What `UpstreamError` holds beside its fault. */
interface UpstreamDetail {
  /**
   * The method of the call, by which `isOutcomeUnknown` is decided.
   *
   * @default 'GET'
   */
  method?: string;
  /** The status the service answered, when it did. */
  status?: number | undefined;
  /** The JSON of its refusal. */
  refusal?: unknown;
  /** The seconds it asks to wait. */
  retryAfter?: number | undefined;
  /** What exactly could not be used. */
  reason?: UpstreamReason;
  /** What the connection failed with. */
  cause?: unknown;
}

/** Whether a `POST` or a `PATCH` may have been done although nobody said so. */
const isLost = (fault: UpstreamFault, { method = 'GET', status = 0 }: UpstreamDetail): boolean =>
  !REPEATABLE.has(method) && (fault !== 'refused' || status === 408 || status >= 500);

/** The standard error a fault answers when nobody catches it. */
const createFailure = (fault: UpstreamFault, isOutcomeUnknown: boolean) => {
  if (isOutcomeUnknown) {
    return standardErrors.outcomeUnknown.create();
  }
  return standardErrors[fault === 'timeout' ? 'upstreamTimeout' : 'upstreamUnavailable'].create();
};

/**
 * What a call throws when the service did not answer what was asked. Left alone, it answers
 * `UPSTREAM_TIMEOUT`, `UPSTREAM_UNAVAILABLE` or, for a write whose answer was lost, `OUTCOME_UNKNOWN`. Catch
 * it to say more: `if (error.status === 404)`.
 */
export class UpstreamError extends OperationError {
  /** Why it failed. */
  readonly fault: UpstreamFault;
  /** The status the service answered, when it did. */
  readonly status: number | undefined;
  /** The JSON of its refusal, for the code it gives. It is the service's text: never log it, never answer it. */
  readonly refusal: unknown;
  /** The seconds it asks to wait, from `Retry-After`. */
  override readonly retryAfter: number | undefined;
  /**
   * What exactly could not be used, when the fault does not say it: `too_large`, `invalid_json`,
   * `undeclared`.
   */
  readonly reason: UpstreamReason | undefined;
  /** Whether a `POST` or a `PATCH` may have been done: look before you repeat it. */
  readonly isOutcomeUnknown: boolean;

  constructor(fault: UpstreamFault, detail: UpstreamDetail = {}) {
    const isOutcomeUnknown = isLost(fault, detail);
    super(createFailure(fault, isOutcomeUnknown), 'cause' in detail ? { cause: detail.cause } : undefined);
    this.name = 'UpstreamError';
    this.fault = fault;
    this.status = detail.status;
    this.refusal = detail.refusal;
    this.retryAfter = detail.retryAfter;
    this.reason = detail.reason;
    this.isOutcomeUnknown = isOutcomeUnknown;
  }
  /** Why it failed, for a log: the status is its own property, and its refusal is the service's text. */
  get [logged](): Pick<ErrorDescription, 'fault' | 'reason'> {
    return { fault: this.fault, ...(this.reason ? { reason: this.reason } : {}) };
  }
}

/** One value of a query; a list repeats the name, and what is absent is left out. */
type QueryValue = string | number | boolean | null | undefined;

/** What a call goes through: a Service Binding, whose `fetch` is the global one's. */
export interface ServiceFetcher {
  /** Sends one request. */
  fetch: (url: string, init: RequestInit) => Promise<Response>;
}

/** The service every call of a `createFetch` reaches. */
export interface ServiceOptions {
  /** Where it answers: `https://api.acme.example`, with the path every call shares, if there is one. */
  origin: string;
  /** What every call sends, such as the credential. A function is asked before each call. */
  headers?: HeadersInit | (() => HeadersInit | Promise<HeadersInit>);
  /**
   * The Service Binding of another Worker of the account, `env.PAYER`: each call goes to it, without leaving
   * Cloudflare. Without it, a call goes out to the internet.
   */
  fetcher?: ServiceFetcher;
  /**
   * The longest a call waits for its whole answer, in milliseconds.
   *
   * @default 15_000
   */
  timeoutMs?: number;
  /**
   * The largest answer a call reads, in bytes: 4 MiB.
   *
   * @default 4_194_304
   */
  maxBytes?: number;
}

/** What a call reads: JSON a schema describes, the bytes, the response itself, or nothing. */
type Expected = TSchema | 'bytes' | 'response' | undefined;

/** What a call answers, by the `answer` it states. */
export type Answer<A> = A extends 'bytes'
  ? {
      /** The whole file, up to `maxBytes`. */
      bytes: Uint8Array<ArrayBuffer>;
      /** Its media type, as the service says it: it proves nothing of what the bytes are. */
      type: string;
    }
  : A extends 'response'
    ? Response
    : A extends undefined
      ? undefined
      : A extends TSchema
        ? StaticDecode<A>
        : never;

/** One call. */
export interface CallOptions<A extends Expected = undefined> extends Pick<
  ServiceOptions,
  'maxBytes' | 'timeoutMs'
> {
  /**
   * Nothing is repeated, whatever the method.
   *
   * @default 'GET'
   */
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  /** What follows `?`, encoded for you: write no value into the path. */
  query?: Readonly<Record<string, QueryValue | readonly QueryValue[]>>;
  /** Sent as JSON. */
  json?: unknown;
  /** Sent as it is: a form or a file. */
  body?: BodyInit;
  /** Added to those of the service; one of the same name replaces it. */
  headers?: HeadersInit;
  /**
   * What the call reads. A schema: the JSON it describes, without the fields it does not name. `'bytes'`: a
   * file, and its type. `'response'`: the response, its body unread, to stream it. Without it, the body is
   * discarded.
   */
  answer?: A;
  /** The request's own signal, so a caller that leaves stops the call. */
  signal?: AbortSignal;
}

/** The address of a call: the service's origin and path, then the call's own, which can never leave them. */
const buildAddress = (origin: string, path: string, query: CallOptions['query'] = {}): URL => {
  if (!path.startsWith('/') || hasDotSegment(path)) {
    throw new TypeError('A path starts with "/" and has no "." or ".." segment. Encode what a caller sends.');
  }
  const url = new URL(`${origin.replace(/\/$/v, '')}${path}`);
  for (const [name, value] of Object.entries(query)) {
    for (const one of Array.isArray(value) ? value : [value]) {
      if (one !== undefined && one !== null) {
        url.searchParams.append(name, String(one));
      }
    }
  }
  return url;
};

/** The error of an answer that could not be read whole. */
const unread = ({ data }: HttpBodyFailure, isLate: boolean): UpstreamFault => {
  if (isLate) {
    return 'timeout';
  }
  return data.reason === 'read_failed' ? 'unreachable' : 'unreadable';
};

/** What a successful response holds, as the call asked for it. */
const readAnswer = async (
  response: Response,
  { answer, maxBytes, method }: { answer: Expected; maxBytes: number; method: string },
  signal: AbortSignal,
): Promise<unknown> => {
  const failed = (fault: UpstreamFault, reason: UpstreamReason) =>
    new UpstreamError(fault, { method, reason, status: response.status });
  if (answer === 'response') {
    return response;
  }
  if (answer === undefined) {
    await response.body?.cancel().catch(() => {});
    return undefined;
  }
  if (answer === 'bytes') {
    const file = await readBodyBytes(response, { maxBytes, signal });
    if (!file.ok) {
      throw failed(unread(file.error, signal.aborted), file.error.data.reason);
    }
    const type = mediaType(response.headers.get('content-type')) || 'application/octet-stream';
    return { bytes: file.value, type };
  }
  const json = await readJsonResponse(response, { maxBytes, signal });
  if (!json.ok) {
    throw failed(unread(json.error, signal.aborted), json.error.data.reason);
  }
  const checked = checkSchema(answer, json.value);
  if (!checked.success) {
    // The caller learns only that the service is unavailable, so the log says what to correct in the schema.
    const fault = schemaMistake(
      'A service answered what its call does not declare',
      answer,
      checked.error.issues,
    );
    reportUnexpected(fault, 'fetch');
    throw failed('unreadable', 'undeclared');
  }
  return checked.data;
};

/**
 * A `fetch` for one service. It never repeats a call and never follows a redirect, which would carry the
 * credential to another address.
 *
 * @example
 *   const acme = createFetch({ origin: 'https://api.acme.example', headers: { authorization: `Bearer ${key}` } });
 *   const { claims } = await acme(`/v2/members/${encodeURIComponent(memberId)}/claims`, { answer: AcmeClaims });
 *   await acme('/v2/claims', { method: 'POST', json: { amount: 1200 } });
 *
 * @see [docs/guides/calling-services.md](https://github.com/getarbol/nube/blob/main/docs/guides/calling-services.md)
 */
export const createFetch =
  (service: ServiceOptions) =>
  async <const A extends Expected = undefined>(
    path: string,
    call: CallOptions<A> = {},
  ): Promise<Answer<A>> => {
    const url = buildAddress(service.origin, path, call.query);
    const deadline = AbortSignal.timeout(call.timeoutMs ?? service.timeoutMs ?? DEFAULTS.timeoutMs);
    const signal = call.signal ? AbortSignal.any([deadline, call.signal]) : deadline;
    const headers = new Headers(
      typeof service.headers === 'function' ? await service.headers() : service.headers,
    );
    for (const [name, value] of new Headers(call.headers)) {
      headers.set(name, value);
    }
    if (call.json !== undefined) {
      headers.set('content-type', 'application/json');
    }
    const body = call.json === undefined ? call.body : JSON.stringify(call.json);
    const { method = 'GET' } = call;
    const request: RequestInit = { body: body ?? null, headers, method, redirect: 'manual', signal };
    let response: Response;
    try {
      response = await (service.fetcher ? service.fetcher.fetch(url.href, request) : fetch(url, request));
    } catch (error) {
      call.signal?.throwIfAborted();
      throw new UpstreamError(deadline.aborted ? 'timeout' : 'unreachable', { method, cause: error });
    }
    const maxBytes = call.maxBytes ?? service.maxBytes ?? DEFAULTS.maxBytes;
    if (!response.ok) {
      const json = await readJsonResponse(response, { maxBytes: MAX_REFUSAL_BYTES, signal });
      const refusal = json.ok ? json.value : undefined;
      const retryAfter = readRetryAfter(response.headers.get('retry-after'), nowMs());
      throw new UpstreamError('refused', { method, refusal, retryAfter, status: response.status });
    }
    try {
      return (await readAnswer(response, { answer: call.answer, maxBytes, method }, signal)) as Answer<A>;
    } catch (error) {
      call.signal?.throwIfAborted();
      throw error;
    }
  };

/** What `createFetch` makes, for a function that takes one. */
export type ServiceFetch = ReturnType<typeof createFetch>;
