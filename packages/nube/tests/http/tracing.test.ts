/**
 * Tracing: Workers traces each invocation natively, and Nube says on its span what it is and how it ended,
 * whatever answered it: an operation, a refusal before one ran, a tool call, a plain route or a document. A
 * span's name and attributes are constant names, ids and codes, never a path requested or a value sent. Each
 * step that runs project code or asks another service has a span of its own, and nothing here makes up a
 * trace id. A host that traces on its own is told of each call through `annotate`.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import { AsyncLocalStorage } from 'node:async_hooks';

import { t } from '../../src';
import type { RecordedSpan } from '../../src/config/cloudflare-workers';
import { tracing } from '../../src/config/cloudflare-workers';
import { nube, registerOperation } from '../../src/core/application/builder';
import { defineErrors, standardErrors } from '../../src/core/errors/errors';
import { err, ok } from '../../src/core/errors/result';
import type { AnnotatedCall } from '../../src/core/http/dispatcher';
import { observeThrough } from '../../src/core/observability/telemetry';
import { mcp } from '../../src/mcp';
import { createTestHandler } from '../../src/testing';
import type { TestHandlerOptions } from '../../src/testing';
import { nativeTraceId, workersRuntime } from '../../src/workers/tracing';
import { known, NoteId } from '../ids';

const [NOTE, DOWN] = [known.note(1), known.note(2)];

vi.mock('cloudflare:workers', () => import('../../src/config/cloudflare-workers'));

const ORIGIN = 'https://notes.example.test';
const READ_NOTES = 'notes:notes:read';
const USE_MCP = 'notes:mcp:use';
const TOKEN = 'reader-token-0123456789';
const TRACE_ID = '4bf92f3577b34da6a3ce929d0e0e4736';

/** One span of a trace: what it says, and the spans that ran inside it. */
interface TracedSpan {
  name: string;
  attributes: Record<string, unknown>;
  status?: { code: string; message?: string };
  spans: TracedSpan[];
}

/** Records spans as Workers does: each inside the one whose work entered it. */
const recordSpans = () => {
  const active = new AsyncLocalStorage<TracedSpan>();
  const toNativeSpan = (span: TracedSpan): RecordedSpan => ({
    setAttributes: (attributes) => Object.assign(span.attributes, attributes),
    updateName: (name) => {
      span.name = name;
    },
    setStatus: (status) => {
      span.status = status;
    },
    spanContext: () => ({ traceId: TRACE_ID, spanId: '00f067aa0ba902b7', traceFlags: 1 }),
  });
  tracing.getActiveSpan = () => {
    const span = active.getStore();
    return span && toNativeSpan(span);
  };
  tracing.enterSpan = (name, work) => {
    const span: TracedSpan = { name, attributes: {}, spans: [] };
    active.getStore()?.spans.push(span);
    return active.run(span, () => work(toNativeSpan(span)));
  };
  /** The span of an invocation, which the platform opens with the request's method for a name. */
  const invocation = async (request: Request, work: () => Promise<Response>) => {
    const span: TracedSpan = { name: request.method, attributes: {}, spans: [] };
    const response = await active.run(span, work);
    await response.clone().text();
    return { span, response };
  };
  return { invocation };
};

/** A notes service whose one operation is a route and a tool, and fails upstream for the note `DOWN`. */
const notes = () =>
  registerOperation(
    nube<Record<string, string>>({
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
      scope: READ_NOTES,
      title: 'Get a note',
      description: 'Read one note.',
      effect: 'read',
      input: t.Object({ noteId: NoteId.schema }, { additionalProperties: false }),
      output: t.Object({ noteId: NoteId.schema }, { additionalProperties: false }),
      http: { method: 'GET', path: '/v1/notes/{noteId}' },
      mcp: { name: 'get_note', idempotent: true },
    },
    async (_context, { noteId }) =>
      noteId === DOWN ? err(standardErrors.upstreamUnavailable.create()) : ok({ noteId }),
  ).build();

/** The service's handler, below `/api` beside a webhook and a page of its own. */
const createHandler = (options: TestHandlerOptions<Record<string, string>> = {}) =>
  createTestHandler(notes(), {
    basePath: '/api',
    transports: [mcp()],
    cors: { origin: ['https://app.example.test'] },
    routes: {
      '/webhooks/lab-results': async () => new Response(null, { status: 401 }),
      '/files/{fileId}': async () => new Response('a file'),
      '/broken': async () => {
        throw new RangeError('no table for ana@example.test');
      },
    },
    verify: async (token) =>
      token === TOKEN
        ? { sub: 'user_1', client_id: 'client_app', org_id: 'org_1', scope: `${READ_NOTES} ${USE_MCP}` }
        : null,
    ...options,
  });

/** A request to the service, with its reader's token unless `authorization` says otherwise. */
const createRequest = (
  path: string,
  { headers, ...init }: RequestInit & { headers?: Record<string, string> } = {},
) => new Request(`${ORIGIN}${path}`, { ...init, headers: { authorization: `Bearer ${TOKEN}`, ...headers } });

/** An MCP request of these messages: one, or a batch as a 2025-03-26 client sends it. */
const mcpRequest = (messages: unknown) =>
  createRequest('/mcp', {
    method: 'POST',
    headers: {
      accept: 'application/json, text/event-stream',
      'content-type': 'application/json',
      'mcp-protocol-version': '2025-03-26',
    },
    body: JSON.stringify(messages),
  });

/** A call of a tool for a note, as one JSON-RPC message. */
const toolCall = (noteId: string, name = 'get_note') => ({
  jsonrpc: '2.0',
  id: noteId,
  method: 'tools/call',
  params: { name, arguments: { noteId } },
});

afterEach(() => {
  delete tracing.getActiveSpan;
  delete tracing.enterSpan;
  observeThrough(undefined);
  vi.restoreAllMocks();
});

describe("an invocation's span", () => {
  /** The span of a request's invocation, and its response. */
  const traced = async (request: Request, options?: TestHandlerOptions<Record<string, string>>) => {
    const { invocation } = recordSpans();
    observeThrough(workersRuntime(false));
    const handler = createHandler(options);
    const invoked = await invocation(request, () => handler(request, {}));
    return invoked;
  };

  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('says which operation answered, for whom and how it ended, around the span of each step', async () => {
    const { span, response } = await traced(createRequest(`/api/v1/notes/${NOTE}`));
    expect(response.status).toBe(200);
    expect(span).toEqual({
      name: 'GET /api/v1/notes/{noteId}',
      attributes: {
        'service.name': 'notes',
        'operation.name': 'getNote',
        'nube.surface': 'http',
        'organization.id': 'org_1',
        'request.id': response.headers.get('x-request-id'),
        'nube.outcome': 'success',
      },
      spans: [{ name: 'authenticate', attributes: {}, spans: [] }],
    });
  });

  it.each([
    {
      refused: 'without a token',
      request: () => createRequest(`/api/v1/notes/${NOTE}`, { headers: { authorization: '' } }),
      name: 'GET /api/v1/notes/{noteId}',
      code: 'UNAUTHORIZED',
      reason: 'missing',
    },
    {
      refused: 'for its input',
      request: () => createRequest(`/api/v1/notes/${NOTE}?noteId=${DOWN}`),
      name: 'GET /api/v1/notes/{noteId}',
      code: 'INVALID_INPUT',
      reason: undefined,
    },
    {
      refused: 'for its method',
      request: () => createRequest(`/api/v1/notes/${NOTE}`, { method: 'DELETE' }),
      name: 'DELETE',
      code: 'HTTP_METHOD_NOT_ALLOWED',
      reason: undefined,
    },
    {
      refused: 'at a path nothing answers',
      request: () => createRequest('/api/v1/people/ana@example.test'),
      name: 'GET',
      code: 'NOT_FOUND',
      reason: undefined,
    },
  ])('says why a request was refused $refused, which is no error of the server', async (refusal) => {
    const { span } = await traced(refusal.request());
    expect(span.name).toBe(refusal.name);
    expect(span.attributes).toMatchObject({ 'nube.outcome': 'failure', 'error.type': refusal.code });
    expect(span.attributes['nube.reason']).toBe(refusal.reason);
    expect(span.status).toBeUndefined();
    expect(JSON.stringify(span)).not.toContain('ana@');
  });

  it('is an error when the server failed', async () => {
    const { span } = await traced(createRequest(`/api/v1/notes/${DOWN}`));
    expect(span.attributes).toMatchObject({
      'nube.outcome': 'failure',
      'error.type': 'UPSTREAM_UNAVAILABLE',
    });
    expect(span.status).toEqual({ code: 'error', message: 'UPSTREAM_UNAVAILABLE' });
  });

  it.each([
    { path: '/webhooks/lab-results', name: 'POST /webhooks/lab-results', outcome: 'failure', type: '401' },
    { path: '/files/ana@example.test', name: 'POST /files/{fileId}', outcome: 'success', type: undefined },
    { path: '/broken', name: 'POST /broken', outcome: 'failure', type: 'INTERNAL_ERROR' },
  ])('names a plain route by the path it was declared at: $name', async ({ path, name, outcome, type }) => {
    const { span } = await traced(createRequest(path, { method: 'POST' }));
    expect(span.name).toBe(name);
    expect(span.attributes).toMatchObject({ 'nube.surface': 'route', 'nube.outcome': outcome });
    expect(span.attributes['error.type']).toBe(type);
    expect(JSON.stringify(span)).not.toContain('ana@');
  });

  it('names a document, and a preflight by the operation the browser asks for', async () => {
    const health = await traced(createRequest('/api/health'));
    expect(health.span.name).toBe('GET /api/health');
    expect(health.span.attributes['nube.outcome']).toBe('success');
    const preflight = await traced(
      createRequest(`/api/v1/notes/${NOTE}`, {
        method: 'OPTIONS',
        headers: { origin: 'https://app.example.test', 'access-control-request-method': 'GET' },
      }),
    );
    expect(preflight.response.status).toBe(204);
    expect(preflight.span.name).toBe('OPTIONS /api/v1/notes/{noteId}');
    expect(preflight.span.attributes['operation.name']).toBe('getNote');
  });

  it('is named after the tool an MCP request calls, whose own span says how the call ended', async () => {
    const { span, response } = await traced(mcpRequest(toolCall(DOWN)));
    expect(span.name).toBe('tools/call get_note');
    const call = {
      'operation.name': 'getNote',
      'nube.surface': 'mcp',
      'organization.id': 'org_1',
      'request.id': response.headers.get('x-request-id'),
      'nube.outcome': 'failure',
      'error.type': 'UPSTREAM_UNAVAILABLE',
    };
    expect(span.attributes).toMatchObject(call);
    const own = span.spans.find(({ name }) => name === 'tools/call get_note');
    expect(own?.attributes).toMatchObject(call);
    expect(own?.status).toEqual({ code: 'error', message: 'UPSTREAM_UNAVAILABLE' });
  });

  it('is a failure when any call of a batch failed, whichever ended last', async () => {
    const { span } = await traced(mcpRequest([toolCall(DOWN), toolCall(NOTE)]));
    expect(span.attributes).toMatchObject({
      'nube.outcome': 'failure',
      'error.type': 'UPSTREAM_UNAVAILABLE',
    });
    const outcomes = span.spans
      .filter(({ name }) => name.startsWith('tools/call'))
      .map(({ attributes }) => attributes['nube.outcome']);
    expect(outcomes).toEqual(['failure', 'success']);
  });

  it('is named after the path of an MCP request that runs no tool', async () => {
    const listed = await traced(mcpRequest({ jsonrpc: '2.0', id: 1, method: 'tools/list' }));
    expect(listed.span.name).toBe('POST /mcp');
    expect(listed.span.attributes).toMatchObject({ 'nube.surface': 'mcp', 'nube.outcome': 'success' });
    const unknown = await traced(mcpRequest(toolCall(NOTE, 'read_ana@example.test')));
    expect(unknown.span.name).toBe('POST /mcp');
    expect(unknown.span.attributes).toMatchObject({ 'nube.outcome': 'failure', 'error.type': 'NOT_FOUND' });
    expect(JSON.stringify(unknown.span)).not.toContain('ana@');
  });

  it('is left alone, and the request answered, when the tracing API throws', async () => {
    tracing.getActiveSpan = () => {
      throw new Error('tracing unavailable');
    };
    observeThrough(workersRuntime(false));
    const response = await createHandler()(createRequest(`/api/v1/notes/${NOTE}`), {});
    expect(response.status).toBe(200);
    expect(nativeTraceId()).toBeNull();
  });
});

describe('the trace id', () => {
  it('is the active span’s, and none is made up when there is no span', async () => {
    expect(nativeTraceId()).toBeNull();
    const { invocation } = recordSpans();
    const { response } = await invocation(createRequest('/'), async () => Response.json(nativeTraceId()));
    expect(await response.json()).toBe(TRACE_ID);
  });
});

describe('annotate', () => {
  /** The service's handler, with every annotation it makes kept in order. */
  const annotated = () => {
    const calls: AnnotatedCall[] = [];
    const handler = createHandler({ annotate: (call) => calls.push(call) });
    return { calls, get: (noteId: string) => handler(createRequest(`/api/v1/notes/${noteId}`), {}) };
  };

  it('names the call by its route template before it runs, then reports its outcome', async () => {
    const { calls, get } = annotated();
    const response = await get(NOTE);
    expect(response.status).toBe(200);
    const call = {
      operation: 'getNote',
      requestId: response.headers.get('x-request-id'),
      surface: 'http',
      organizationId: 'org_1',
      name: 'GET /api/v1/notes/{noteId}',
    };
    expect(calls).toEqual<unknown>([
      call,
      { ...call, outcome: { ok: true }, durationMs: expect.any(Number) },
    ]);
  });

  it("reports a failure's code and status", async () => {
    const { calls, get } = annotated();
    expect((await get(DOWN)).status).toBe(503);
    expect(calls.at(-1)?.outcome).toEqual({ ok: false, code: 'UPSTREAM_UNAVAILABLE', status: 503 });
  });
});
