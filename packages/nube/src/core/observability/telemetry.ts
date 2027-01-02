/**
 * Telemetry on Cloudflare's own observability: `nube.*` lines for Workers Logs, errors for Workers Issues,
 * and traces. The Worker's `observability` settings decide what is kept.
 */
import { nowMs } from '../internal/clock';
import { isRequestId } from '../internal/identifiers';

/** Where background work goes: the runtime's `waitUntil`, such as a Worker's ExecutionContext. */
export interface BackgroundContext {
  /**
   * Keeps `promise` running after the response, as a Worker's `ctx.waitUntil` does. Best effort: never
   * durable.
   */
  waitUntil: (promise: Promise<unknown>) => void;
}
/** Where the trace id of Nube's log lines comes from. */
export interface TelemetryConfig {
  /**
   * Returns the trace id of the active span. `createWorker` sets it to the span Workers traces, so a project
   * never sets it; a runtime of its own reads its active span, never a request header, and never generates
   * one.
   */
  traceId?: () => string | null;
}
/** A `nube.*` log line: its event name and safe, constant fields. Never input, output or credentials. */
export type LogFields = Record<string, string | number | boolean | null | undefined | object>;

/** What a span says besides its name and duration: constant names, ids and counts, never input or output. */
export type SpanAttributes = Readonly<Record<string, string | number | boolean | undefined>>;

/** What a span that already runs is told. */
export interface SpanAnnotation {
  /** The name it takes, instead of the one it started with. */
  name?: string;
  /** Attributes it adds to its own. */
  attributes?: SpanAttributes;
  /** The failure that marks it as an error, by a constant name. */
  error?: string;
}

/** The runtime's own observability. */
export interface NativeRuntime {
  /** Runs `work` in a span of the active trace, which ends when it settles. */
  enterSpan: <T>(name: string, work: () => T, attributes?: SpanAttributes) => T;
  /** Names the active span and adds to what it says. */
  annotateSpan: (annotation: SpanAnnotation) => void;
  /** Records an error on the active span. */
  recordException: (error: Error) => void;
  /** Whether this is `vp dev`, where an error is shown whole to the person who wrote it. */
  development: boolean;
}

/**
 * The isolate's runtime, or none, as in a test or another host. An isolate serves one Worker, so it is said
 * once.
 */
let current: NativeRuntime | undefined;

/** Observes through this runtime from now on; undefined observes nothing. */
export const observeThrough = (runtime: NativeRuntime | undefined): void => {
  current = runtime;
};

/** Runs `work` in a native span, or alone where the runtime traces nothing. */
export const inSpan = <T>(name: string, work: () => T, attributes?: SpanAttributes): T =>
  current ? current.enterSpan(name, work, attributes) : work();

/** Names the active span and adds to what it says, where there is one: `cron 0 8 * * *`. */
export const annotateSpan = (annotation: SpanAnnotation): void => {
  current?.annotateSpan(annotation);
};

/** Records an error on the active span, where there is one. */
const recordException = (error: Error): void => {
  current?.recordException(error);
};

/** Whether this is `vp dev`. */
const inDevelopment = (): boolean => current?.development === true;

/** Microseconds from `started` to `until` or now, each a `performance.now()` reading. */
export const elapsedMicros = (started: number, until = performance.now()): number =>
  Math.max(0, Math.round((until - started) * 1000));

/**
 * Writes one structured line, which Workers Logs indexes field by field: `event = "nube.unexpected"`. It is a
 * warning, since an error line would open an issue for each request. Never throws.
 */
export const logEvent = (event: string, fields: LogFields = {}): void => {
  try {
    console.warn(JSON.stringify({ event, ...fields }));
  } catch {
    /* Diagnostics are best effort. */
  }
};

/**
 * Under `vp dev`, one line for what just finished: `POST /api/v1/notes ok 12 ms`, `cron sweep failed 3 ms`.
 * It writes nothing anywhere else, where Workers Logs keeps a line for each invocation of its own.
 */
export const showFinished = (name: string, outcome: string, startedAt: number): void => {
  if (inDevelopment()) {
    const milliseconds = Math.round(performance.now() - startedAt);
    console.info(`${name}  ${outcome}  ${milliseconds} ms`);
  }
};

/** A credential assignment, an authorization header, a URL with user info or the parameters of a query. */
const SENSITIVE =
  /(?:password|passwd|passphrase|pwd|clave|contrase[ñn]a|token|secret|api[_\-]?key|signature|cookie|authorization|params)["']?\s*[:=]|\b(?:bearer|basic)\s+\S|:\/\/[^\/\s@]+@|-----BEGIN .*PRIVATE KEY|\beyJ[\w\-]+\.[\w\-]+\./iv;

/** A short diagnostic without a recognizable credential. Unknown formats still need care at the source. */
const logMessage = (text: string): string =>
  text.length > 8192 || SENSITIVE.test(text) ? '[withheld]' : text;

/** A trace can be exported separately from the logs. Only the exception class belongs there. */
const exceptionClass = (error: Error): string =>
  /^(?:Error|[A-Z][a-zA-Z]{0,60}(?:Error|Exception))$/v.test(error.name) ? error.name : 'Error';

/** Preserve the original stack without sending a provider response, a cause or other attached fields. */
const forConsole = (thrown: unknown): Error | string => {
  if (typeof thrown === 'string') {
    return logMessage(thrown);
  }
  if (!(thrown instanceof Error)) {
    return new Error('A non-error value was thrown.');
  }
  const name = exceptionClass(thrown);
  const message = logMessage(thrown.message);
  const stack = thrown.stack ?? '';
  const clean = name === thrown.name && message === thrown.message && logMessage(stack) === stack;
  if (clean && !('cause' in thrown) && !('errors' in thrown) && Object.keys(thrown).length === 0) {
    return thrown;
  }
  const copy = new Error(message);
  copy.name = name;
  copy.stack = clean ? stack : String(copy);
  return copy;
};

/**
 * Logs a failure the call survives or answers: the error, which Workers Issues groups, then the line with its
 * fields, which `vp dev` leaves out.
 */
export const logFailure = (event: string, fields: LogFields = {}, error?: unknown): void => {
  const thrown = error ?? new Error(event);
  try {
    console.error(forConsole(thrown));
    if (current && thrown instanceof Error) {
      const exception = new Error(exceptionClass(thrown));
      exception.name = exception.message;
      exception.stack = exception.name;
      recordException(exception);
    }
  } catch {
    // A thrown object may have a getter that throws too. Reporting it must never break the response.
  }
  if (error === undefined || !inDevelopment()) {
    logEvent(event, fields);
  }
};

/** The active span's trace id, when it is a valid non-zero W3C trace id; never a generated one. */
export const activeTraceId = (config?: TelemetryConfig): string | null => {
  try {
    const id = config?.traceId?.();
    if (!id || !/^[0-9a-f]{32}$/v.test(id) || /^0+$/v.test(id)) {
      return null;
    }
    return id;
  } catch {
    return null;
  }
};

/** Whether a switch (`enabled` of capture or the meter) is on for this env. */
export const switchedOn = <E>(
  enabled: boolean | ((env: E) => boolean) | undefined,
  env: E,
  failedEvent: string,
) => {
  if (typeof enabled !== 'function') {
    return enabled !== false;
  }
  try {
    return enabled(env) === true;
  } catch (error) {
    logFailure(failedEvent, {}, error);
    return false;
  }
};

/**
 * Logs an unexpected error with what is known of the call it broke: its `surface`, its request's id, its
 * operation.
 */
export const logUnexpected = (error: unknown, call: LogFields & { surface: string }): void => {
  logFailure('nube.unexpected', call, error);
};

/**
 * Logs a call that answered a failure it may answer, `nube.operation.failed`: its code, its status and the
 * declared fields to correct. The error thrown with one of the server's is logged too. Under `vp dev` the
 * call's own line says the code.
 */
export const logFailed = (
  call: {
    operation: string;
    surface: string | undefined;
    requestId: string;
    errorCode: string;
    httpStatus: number;
    fields?: string[];
  },
  thrown: Error | undefined,
): void => {
  if (thrown && call.httpStatus >= 500) {
    logFailure('nube.operation.failed', call, thrown);
  } else if (!inDevelopment()) {
    logEvent('nube.operation.failed', call);
  }
};

/**
 * Logs an unexpected error, `nube.unexpected`: the error with its stack, which opens or joins an issue in
 * Workers Issues, and a line with its surface and the request's id.
 */
export const reportUnexpected = (
  /** What was caught. Its message is logged, so an error that quotes a credential never comes here. */
  error: unknown,
  /** Where it happened, a constant name such as `laboratory-sync`. */
  surface = 'application',
  /** The call it belongs to, `principal.requestId` in a handler. */
  requestId?: string,
): void => {
  logUnexpected(error, { surface, requestId });
};

/**
 * Says which event handler threw. The platform records the error itself when it is thrown on, so an error
 * line here would count it twice.
 */
export const reportThrown = (error: unknown, surface: string): void => {
  if (inDevelopment()) {
    console.error(forConsole(error));
    return;
  }
  logEvent('nube.unexpected', { surface });
};

/**
 * Logs a request refused before any operation ran, `nube.admission.rejected`, with why. Never a path, a
 * header or a body.
 */
export const logAdmission = (
  manifest: { name: string; telemetry?: TelemetryConfig },
  refusal: {
    operation: string | null;
    requestId: string;
    surface: 'http' | 'mcp';
    started: number;
    errorCode: string;
    reason?: string | undefined;
  },
): void => {
  if (inDevelopment()) {
    return;
  }
  logEvent('nube.admission.rejected', {
    service: manifest.name,
    operation: refusal.operation,
    requestId: refusal.requestId,
    traceId: activeTraceId(manifest.telemetry),
    surface: refusal.surface,
    occurredAt: nowMs(),
    durationMicros: elapsedMicros(refusal.started),
    errorCode: refusal.errorCode,
    reason: refusal.reason,
  });
};

/** Whether a W3C `traceparent` header of version 00 parses: not malformed, and neither id all zeros. */
const validTraceParent = (header: string | undefined): boolean => {
  const match = header && /^00-([0-9a-f]{32})-([0-9a-f]{16})-[0-9a-f]{2}$/v.exec(header);
  return Boolean(match?.[1] && match[2] && !/^0+$/v.test(match[1]) && !/^0+$/v.test(match[2]));
};

/**
 * What durable work keeps with its data to tie each later attempt to the request that started it. No
 * principal, token, argument or customer id belongs in it.
 */
export interface DurableCorrelation {
  /** The id of the request that started the work: a UUID or a Cloudflare ray id. */
  requestId: string;
  /**
   * The originating request's W3C `traceparent`, which a new attempt span links to; absent when there was
   * none or it did not parse.
   */
  originTraceParent?: string;
}
/**
 * The correlation to persist with durable work: a valid request id and, when it parses, the originating
 * `traceparent`. A request id that is not one throws a TypeError.
 */
export const durableCorrelation = (
  /** The call that starts the work, `principal.requestId` in a handler. */
  requestId: string,
  /** Its `traceparent`, which ties the later trace to this one. */
  originTraceParent?: string,
): DurableCorrelation => {
  if (!isRequestId(requestId)) {
    throw new TypeError('Invalid correlation id');
  }
  const correlation: DurableCorrelation = {
    requestId,
    ...(originTraceParent && validTraceParent(originTraceParent) ? { originTraceParent } : {}),
  };
  return correlation;
};
