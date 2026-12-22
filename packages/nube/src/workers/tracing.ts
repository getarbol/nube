/**
 * Workers traces, as Nube writes to them: the name and attributes of each invocation's span, a span for each step
 * of a call that runs project code or asks another service, and the trace id its records carry. Workers keeps the
 * trace and exports it to any OpenTelemetry destination the Worker's observability names, with no SDK here.
 */
import { tracing } from 'cloudflare:workers';

import type { AnnotatedCall } from '../core/http/dispatcher';
import { isRequestId } from '../core/internal/identifiers';
import type { NativeRuntime, SpanAttributes } from '../core/observability/telemetry';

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
  recordException(error) {
    onActiveSpan((span) => {
      span.recordException?.(error);
      span.setStatus?.({ code: 'error', message: error.name });
    });
  },
});

/** Names the invocation's span, such as `cron 0 8 * * *`, and says what it is about. */
export const nameInvocation = (name: string, attributes: SpanAttributes): void => {
  onActiveSpan((span) => {
    span.updateName?.(name);
    span.setAttributes({ ...attributes });
  });
};

/**
 * Names the active span after the call (`POST /api/v1/notes/{noteId}`, or `tools/call <tool>`) and sets its
 * service, operation, request id, surface and organization; once the call has answered, its outcome and its
 * failure code as `error.type`, and an error status for a server failure.
 */
export const annotateInvocation = (service: string, call: AnnotatedCall): void => {
  const { outcome } = call;
  if (!outcome) {
    nameInvocation(call.name, {
      'service.name': service,
      'operation.name': call.operation,
      'nube.surface': call.surface,
      'organization.id': call.organizationId,
      ...(isRequestId(call.requestId) ? { 'request.id': call.requestId } : {}),
    });
    return;
  }
  onActiveSpan((span) => {
    span.setAttributes({
      'nube.outcome': outcome.ok ? 'success' : 'failure',
      ...(outcome.ok ? {} : { 'error.type': outcome.code }),
    });
    if (!outcome.ok && outcome.status >= 500) {
      span.setStatus?.({ code: 'error', message: outcome.code });
    }
  });
};

/** The active span's trace id, as Workers traces and exports it; null without native tracing. */
export const nativeTraceId = (): string | null => {
  let traceId: string | null = null;
  onActiveSpan((span) => {
    traceId = span.spanContext?.().traceId ?? null;
  });
  return traceId;
};
