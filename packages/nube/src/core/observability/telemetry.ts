/**
 * Telemetry on Cloudflare's own observability: structured `nube.*` log lines that Workers Logs indexes, errors that
 * Workers Issues groups, and Workers traces, which `createWorker` installs as the isolate's runtime. The Worker's
 * `observability` settings decide whether any of it is kept, as for every other line and span of the Worker.
 */
import { nowMs } from '../internal/clock';
import { isRequestId } from '../internal/identifiers';
import { describeError, reportableError } from './diagnostics';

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

/** The isolate's runtime, or none, as in a test or another host. An isolate serves one Worker, so it is said once. */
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
 * Writes one structured log line, `{ event, ...fields }`, which Workers Logs indexes field by field: query it with
 * `event = "nube.unexpected"`. It is a warning: an error line would open an issue of its own for each request, since
 * its text holds the request's id. Never throws.
 */
export const logEvent = (event: string, fields: LogFields = {}): void => {
  try {
    console.warn(JSON.stringify({ event, ...fields }));
  } catch {
    /* Diagnostics are best effort. */
  }
};

/**
 * Under `vp dev`, one line for what just finished: `POST /api/v1/notes  ok  12 ms`, `cron sweep  failed  3 ms`. It
 * writes nothing anywhere else, where Workers Logs keeps a line for each invocation of its own.
 */
export const showFinished = (name: string, outcome: string, startedAt: number): void => {
  if (inDevelopment()) {
    const milliseconds = Math.round(performance.now() - startedAt);
    console.info(`${name}  ${outcome}  ${milliseconds} ms`);
  }
};

/**
 * Logs a failure the call survives or answers: the error itself at the error level, which Workers Issues groups by
 * its class and stack, then the structured line with its fields. Under `vp dev` it is the error thrown, whole, and
 * nothing else; anywhere else it is `reportableError`'s, which withholds a message that may hold data.
 */
export const logFailure = (event: string, fields: LogFields = {}, error?: unknown): void => {
  try {
    const { surface } = fields;
    const context = typeof surface === 'string' ? `Unexpected in ${surface}` : event;
    const reported = reportableError(error, context);
    recordException(reported);
    if (error !== undefined && inDevelopment()) {
      console.error(error);
      return;
    }
    console.error(reported);
  } catch {
    /* Diagnostics are best effort. */
  }
  logEvent(event, fields);
};

/** The active span's trace id, when it is a valid non-zero W3C trace id; never a generated one. */
export const activeTraceId = (config?: TelemetryConfig): string | null => {
  try {
    const id = config?.traceId?.();
    if (!id || !/^[0-9a-f]{32}$/.test(id) || /^0+$/.test(id)) {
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
  failedEvent: string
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

/** Logs an unexpected error with what is known of the call it broke: its `surface`, its request's id, its operation. */
export const logUnexpected = (error: unknown, call: LogFields & { surface: string }): void => {
  const thrown = error ?? new Error('Nothing was thrown.');
  logFailure('nube.unexpected', { ...call, ...describeError(error) }, thrown);
};

/**
 * Logs an unexpected error, `nube.unexpected`: the error with its stack, which opens or joins an issue in Workers
 * Issues, and a line with its surface, the request's id and the error's safe description.
 */
export const reportUnexpected = (
  /** What was caught. Its message is withheld, since it may quote data. */
  error: unknown,
  /** Where it happened, a constant name such as `billing-sync`. */
  surface = 'application',
  /** The call it belongs to, `principal.requestId` in a handler. */
  requestId?: string
): void => {
  logUnexpected(error, { surface, requestId });
};

/**
 * Describes an error an event handler threw, in a `nube.unexpected` line. The platform records the error itself with
 * its stack when it is thrown on, so an error line here would count it twice; `vp dev` alone shows it.
 */
export const reportThrown = (error: unknown, surface: string): void => {
  if (inDevelopment()) {
    console.error(error);
    return;
  }
  logEvent('nube.unexpected', { surface, ...describeError(error) });
};

/**
 * Logs a request refused before any operation ran (`nube.admission.rejected`): the operation when known,
 * the request and trace ids, the surface, the timing, the failure code and, for a credential, why it was refused. Never
 * a path, header or body. Under `vp dev` the request's own line says it.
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
  }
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
  const match = header && /^00-([0-9a-f]{32})-([0-9a-f]{16})-[0-9a-f]{2}$/.exec(header);
  return Boolean(match?.[1] && match[2] && !/^0+$/.test(match[1]) && !/^0+$/.test(match[2]));
};

/**
 * The correlation durable work persists with its domain data, so each later attempt can be tied to the
 * request that started it: the owner starts a span for each attempt and links it to the origin, rather than
 * keeping the request's span open. No principal, token, baggage, arguments or customer ids belong in it.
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
  originTraceParent?: string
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
