/**
 * Tracing: Workers traces each request natively, and the Worker only annotates the active span. The HTTP handler
 * names the call before it runs and reports its outcome after; `annotateInvocation` turns those into the span's
 * name, attributes and error status, and `nativeTraceId` reads the trace id records carry. Each step that runs
 * project code or asks another service has a native span of its own. Nothing here makes up a trace id.
 */
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';

import { t } from '../../src';
import type { RecordedSpan } from '../../src/config/cloudflare-workers';
import { tracing } from '../../src/config/cloudflare-workers';
import { nube, registerOperation } from '../../src/core/application/builder';
import { defineErrors, standardErrors } from '../../src/core/errors/errors';
import { err, ok } from '../../src/core/errors/result';
import type { AnnotatedCall } from '../../src/core/http/dispatcher';
import { createRequestDispatcher } from '../../src/core/http/dispatcher';
import { annotateInvocation, nativeTraceId } from '../../src/workers/tracing';

vi.mock('cloudflare:workers', () => import('../../src/config/cloudflare-workers'));

const ORIGIN = 'https://notes.example.test';
const SCOPE = 'notes:notes:read';
const TOKEN = 'reader-token-0123456789';
const TRACE_ID = '4bf92f3577b34da6a3ce929d0e0e4736';

/** A notes service whose one route fails upstream for the note `down`. */
const notes = () =>
  registerOperation(
    nube({
      name: 'notes',
      namespace: 'notes',
      title: 'Notes',
      version: '1',
      origin: ORIGIN,
      tokens: { audience: `${ORIGIN}/mcp` },
      errors: defineErrors({}),
    }),
    'getNote',
    {
      scope: SCOPE,
      title: 'Get a note',
      description: 'Read one note.',
      effect: 'read',
      input: t.Object({ noteId: t.String() }, { additionalProperties: false }),
      output: t.Object({ noteId: t.String() }, { additionalProperties: false }),
      http: { method: 'GET', path: '/v1/notes/{noteId}' },
    },
    async (_context, { noteId }) =>
      noteId === 'down' ? err(standardErrors.upstreamUnavailable.create()) : ok({ noteId })
  ).build();

/** The handler of `notes`, with every annotation it makes kept in order. */
const annotated = () => {
  const calls: AnnotatedCall[] = [];
  const dispatch = createRequestDispatcher(
    notes(),
    { annotate: (call) => calls.push(call) },
    {
      verify: async (token) =>
        token === TOKEN ? { sub: 'user_1', client_id: 'client_app', org_id: 'org_1', scope: SCOPE } : null,
    }
  );
  const requestTo = (noteId: string) =>
    dispatch(
      new Request(`${ORIGIN}/v1/notes/${noteId}`, { headers: { authorization: `Bearer ${TOKEN}` } }),
      {},
      { waitUntil: () => {} }
    );
  return { calls, get: requestTo };
};

/** A span that records what is set on it. */
const recordedSpan = () => {
  const span = {
    name: '',
    attributes: {} as Record<string, unknown>,
    status: undefined as undefined | { code: string; message?: string },
  };
  const native: RecordedSpan = {
    setAttributes: (attributes) => Object.assign(span.attributes, attributes),
    updateName: (name) => {
      span.name = name;
    },
    setStatus: (status) => {
      span.status = status;
    },
    spanContext: () => ({ traceId: TRACE_ID, spanId: '00f067aa0ba902b7', traceFlags: 1 }),
  };
  return { span, native };
};

afterEach(() => {
  delete tracing.getActiveSpan;
});

describe('annotate', () => {
  it('names the call by its route template before it runs, then reports its outcome', async () => {
    const { calls, get } = annotated();
    const response = await get('n_1');
    expect(response.status).toBe(200);
    const requestId = response.headers.get('x-request-id');
    expect(calls).toEqual([
      {
        operation: 'getNote',
        requestId,
        surface: 'http',
        organizationId: 'org_1',
        name: 'GET /v1/notes/{noteId}',
      },
      {
        operation: 'getNote',
        requestId,
        surface: 'http',
        organizationId: 'org_1',
        name: 'GET /v1/notes/{noteId}',
        outcome: { ok: true },
        durationMs: expect.any(Number),
      },
    ]);
  });

  it("reports a failure's code and status", async () => {
    const { calls, get } = annotated();
    expect((await get('down')).status).toBe(503);
    expect(calls.at(-1)?.outcome).toEqual({ ok: false, code: 'UPSTREAM_UNAVAILABLE', status: 503 });
  });
});

describe('native span', () => {
  const call: AnnotatedCall = {
    operation: 'getNote',
    requestId: '0b6b8f8a-4f4e-4c55-9c8d-1f2e3a4b5c6d',
    surface: 'http',
    organizationId: 'org_1',
    name: 'GET /v1/notes/{noteId}',
  };

  it('takes the name and attributes of the call, then its outcome', () => {
    const { span, native } = recordedSpan();
    tracing.getActiveSpan = () => native;
    annotateInvocation('notes', call);
    annotateInvocation('notes', { ...call, outcome: { ok: true } });
    expect(span).toEqual({
      name: 'GET /v1/notes/{noteId}',
      attributes: {
        'service.name': 'notes',
        'operation.name': 'getNote',
        'nube.surface': 'http',
        'organization.id': 'org_1',
        'request.id': call.requestId,
        'nube.outcome': 'success',
      },
      status: undefined,
    });
  });

  it('marks a server failure as an error, and leaves a refusal of the caller unset', () => {
    const refused = recordedSpan();
    tracing.getActiveSpan = () => refused.native;
    annotateInvocation('notes', { ...call, outcome: { ok: false, code: 'NOT_FOUND', status: 404 } });
    expect(refused.span.attributes).toMatchObject({
      'nube.outcome': 'failure',
      'error.type': 'NOT_FOUND',
    });
    expect(refused.span.status).toBeUndefined();

    const failed = recordedSpan();
    tracing.getActiveSpan = () => failed.native;
    annotateInvocation('notes', {
      ...call,
      outcome: { ok: false, code: 'UPSTREAM_UNAVAILABLE', status: 503 },
    });
    expect(failed.span.status).toEqual({ code: 'error', message: 'UPSTREAM_UNAVAILABLE' });
  });

  it('reads the trace id from the active span, and makes none up when there is no span', () => {
    expect(nativeTraceId()).toBeNull();
    tracing.getActiveSpan = () => recordedSpan().native;
    expect(nativeTraceId()).toBe(TRACE_ID);
  });

  it('leaves the call alone when the tracing API throws', () => {
    tracing.getActiveSpan = () => {
      throw new Error('tracing unavailable');
    };
    expect(() => annotateInvocation('notes', call)).not.toThrow();
    expect(nativeTraceId()).toBeNull();
  });
});
