/**
 * Workers traces, as Nube writes to them: a span for each step that runs project code or asks another
 * service, and the trace id of its records.
 */
import { tracing } from 'cloudflare:workers';

import type { NativeRuntime } from '../core/observability/telemetry';

/** A span of the runtime, which may offer only part of it. */
type NativeSpan = Pick<Span, 'setAttributes'> & Partial<Span>;

/** The tracing API of the runtime this Worker runs in, which may offer only part of it. */
const native: Partial<Tracing> = tracing;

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
    return native.enterSpan(name, (span) => {
      if (attributes) {
        span.setAttributes(attributes);
      }
      return work();
    });
  },
  annotateSpan({ name, attributes, error }) {
    onActiveSpan((span) => {
      if (name) {
        span.updateName?.(name);
      }
      if (attributes) {
        span.setAttributes(attributes);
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
