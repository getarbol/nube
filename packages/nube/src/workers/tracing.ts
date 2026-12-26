/**
 * Workers traces, as Nube writes to them: what the core says of the span that runs, a span for each step of a call
 * that runs project code or asks another service, and the trace id its records carry. Workers keeps the trace and
 * exports it to any OpenTelemetry destination the Worker's observability names, with no SDK here.
 */
import { tracing } from 'cloudflare:workers';

import type { NativeRuntime } from '../core/observability/telemetry';

/** What this module calls of a span; a runtime may offer only part of it. */
interface NativeSpan {
  setAttributes: (attributes: Record<string, string | number | boolean | undefined>) => unknown;
  updateName?: (name: string) => unknown;
  setStatus?: (status: { code: 'unset' | 'ok' | 'error'; message?: string }) => unknown;
  spanContext?: () => { traceId: string };
  recordException?: (error: Error) => void;
}

/** What this module calls of the tracing API; a runtime may offer only part of it. */
interface NativeTracing {
  getActiveSpan?: () => NativeSpan | undefined;
  enterSpan?: <T>(name: string, work: (span: NativeSpan) => T) => T;
}

/** The tracing API of the runtime this Worker runs in. */
const native = tracing as NativeTracing;

/** Writes to the active span, when the runtime offers one. Support can differ between runtime versions. */
const onActiveSpan = (write: (span: NativeSpan) => void): void => {
  try {
    const span = native.getActiveSpan?.();
    if (span) {
      write(span);
    }
  } catch {
    /* A trace is best effort. */
  }
};

/** Workers traces as the core observes through them. */
export const workersRuntime = (development: boolean): NativeRuntime => ({
  development,
  enterSpan(name, work, attributes) {
    if (!native.enterSpan) {
      return work();
    }
    const traced = native.enterSpan(name, (span) => {
      if (attributes) {
        span.setAttributes({ ...attributes });
      }
      return work();
    });
    return traced;
  },
  annotateSpan({ name, attributes, error }) {
    onActiveSpan((span) => {
      if (name) {
        span.updateName?.(name);
      }
      if (attributes) {
        span.setAttributes({ ...attributes });
      }
      if (error) {
        span.setStatus?.({ code: 'error', message: error });
      }
    });
  },
  recordException(error) {
    onActiveSpan((span) => {
      span.recordException?.(error);
      span.setStatus?.({ code: 'error', message: error.name });
    });
  },
});

/** The active span's trace id, as Workers traces and exports it; null without native tracing. */
export const nativeTraceId = (): string | null => {
  let traceId: string | null = null;
  onActiveSpan((span) => {
    traceId = span.spanContext?.().traceId ?? null;
  });
  return traceId;
};
