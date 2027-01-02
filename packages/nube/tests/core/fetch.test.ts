import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
/** Calls to a service that is not ours: what is sent, what is read and what each way of failing becomes. */
import { once } from 'node:events';

import { describeError } from '../../src';
import { createFetch, UpstreamError } from '../../src/fetch';
import { t } from '../../src/schemas';

const Claims = t.Object({ claims: t.Array(t.Object({ id: t.String() })) });
const send = vi.fn<typeof fetch>();
beforeEach(() => vi.stubGlobal('fetch', send));
afterEach(() => {
  vi.unstubAllGlobals();
  send.mockReset();
});

const acme = createFetch({
  origin: 'https://api.acme.example/v2/',
  headers: () => Promise.resolve({ 'x-api-key': 'key', accept: 'application/json' }),
});
/** What a call threw. */
const catchFailure = async (call: Promise<unknown>): Promise<UpstreamError> => {
  try {
    await call;
  } catch (error) {
    if (error instanceof UpstreamError) {
      return error;
    }
    throw error;
  }
  throw new Error('The call did not fail.');
};

describe('createFetch', () => {
  it('calls another Worker through its binding, and never over the Internet', async () => {
    const fetcher = { fetch: vi.fn(() => Promise.resolve(Response.json({ claims: [{ id: 'claim_1' }] }))) };
    const payer = createFetch({ origin: 'https://payer.example.test/api/v1', fetcher });
    expect(await payer('/claims', { answer: Claims })).toEqual({ claims: [{ id: 'claim_1' }] });
    expect(fetcher.fetch).toHaveBeenCalledWith(
      'https://payer.example.test/api/v1/claims',
      expect.objectContaining({ method: 'GET', redirect: 'manual' }),
    );
    expect(send).not.toHaveBeenCalled();
  });

  it('sends the credential, the query and the body of the call, and never follows a redirect', async () => {
    send.mockImplementation(() => Promise.resolve(Response.json({ claims: [] })));
    await acme('/claims', { query: { state: ['open', 'paid'], page: 2, after: undefined }, answer: Claims });
    await acme('/claims', { method: 'POST', json: { amount: 1 }, headers: { 'x-api-key': 'another' } });
    const [[url, read] = [], [, written] = []] = send.mock.calls;
    expect(String(url)).toBe('https://api.acme.example/v2/claims?state=open&state=paid&page=2');
    expect(read).toMatchObject({ method: 'GET', redirect: 'manual', body: null });
    expect(Object.fromEntries(new Headers(read?.headers))).toEqual({
      accept: 'application/json',
      'x-api-key': 'key',
    });
    expect(written).toMatchObject({ method: 'POST', body: '{"amount":1}' });
    expect(new Headers(written?.headers).get('content-type')).toBe('application/json');
    expect(new Headers(written?.headers).get('x-api-key')).toBe('another');
  });

  it('refuses a path that would leave the service', async () => {
    const leaves = ['claims', '/claims/../admin', '/claims/%2e%2E/admin', '/claims/..'];
    const endsEarly = [
      '/claims/..?full=1',
      '/claims/.#lines',
      '/claims/%2E%2e?full=1',
      String.raw`/claims/..\admin`,
      String.raw`/..\admin`,
    ];
    for (const path of [...leaves, ...endsEarly]) {
      await expect(acme(path), path).rejects.toThrow(TypeError);
    }
    expect(send).not.toHaveBeenCalled();
    for (const path of ['/claims/...', '/claims/.well-known', '/claims/a..b?full=..', '/claims?from=../a']) {
      send.mockResolvedValueOnce(new Response(null, { status: 204 }));
      await acme(path);
    }
    expect(send).toHaveBeenCalledTimes(4);
  });

  it('answers what the call asked for: JSON without other fields, bytes, the response or nothing', async () => {
    send.mockResolvedValueOnce(Response.json({ claims: [{ id: 'a', secret: 1 }], next: 2 }));
    expect(await acme('/claims', { answer: Claims })).toStrictEqual({ claims: [{ id: 'a' }] });
    send.mockResolvedValueOnce(new Response('abc', { headers: { 'content-type': 'Audio/MPEG; x=1' } }));
    const file = await acme('/audio', { answer: 'bytes' });
    expect([file.type, new TextDecoder().decode(file.bytes)]).toEqual(['audio/mpeg', 'abc']);
    const streamed = new Response('abc');
    send.mockResolvedValueOnce(streamed);
    expect(await acme('/audio', { answer: 'response' })).toBe(streamed);
    send.mockResolvedValueOnce(new Response('ignored'));
    expect(await acme('/claims/1', { method: 'DELETE' })).toBeUndefined();
  });

  it('says how a call failed, and answers a standard error that names nobody', async () => {
    const refusal = Response.json(
      { detail: { code: 'quota' } },
      { status: 429, headers: { 'retry-after': '7' } },
    );
    send.mockResolvedValueOnce(refusal);
    expect(await catchFailure(acme('/claims', { answer: Claims }))).toMatchObject({
      code: 'UPSTREAM_UNAVAILABLE',
      fault: 'refused',
      refusal: { detail: { code: 'quota' } },
      retryAfter: 7,
      status: 429,
    });
    send.mockResolvedValueOnce(new Response('<html>', { status: 404 }));
    expect(await catchFailure(acme('/claims'))).toMatchObject({
      fault: 'refused',
      refusal: undefined,
      status: 404,
    });
    send.mockResolvedValueOnce(Response.json({ claims: [] }));
    expect(await catchFailure(acme('/claims', { answer: Claims, maxBytes: 4 }))).toMatchObject({
      fault: 'unreadable',
    });
    send.mockRejectedValueOnce(new TypeError('connection lost'));
    expect(await catchFailure(acme('/claims'))).toMatchObject({ fault: 'unreachable', status: undefined });
  });

  it('keeps what the connection failed with, which a log names without its message', async () => {
    const lost = new TypeError('connection lost to ana.example.test');
    send.mockRejectedValueOnce(lost);
    const failure = await catchFailure(acme('/claims'));
    expect(failure.cause).toBe(lost);
    const described = describeError(failure);
    expect(described).toMatchObject({
      name: 'UpstreamError',
      code: 'UPSTREAM_UNAVAILABLE',
      fault: 'unreachable',
      causes: ['TypeError'],
    });
    expect(JSON.stringify(described)).not.toContain('ana.example.test');
  });

  it('tells apart the answers it could not read', async () => {
    const json = { headers: { 'content-type': 'application/json' } };
    const answers = {
      unexpected_content_type: new Response('<html>'),
      invalid_json: new Response('{', json),
      too_large: Response.json({ claims: [], note: 'x'.repeat(64) }),
    };
    for (const [reason, response] of Object.entries(answers)) {
      send.mockResolvedValueOnce(response);
      const failure = await catchFailure(acme('/claims', { answer: Claims, maxBytes: 32 }));
      expect(failure).toMatchObject({ fault: 'unreadable', reason, status: 200 });
      expect(describeError(failure)).toMatchObject({ fault: 'unreadable', reason, status: 200 });
    }
  });

  it('logs what an answer has that its call does not declare, for whoever wrote the schema', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    send.mockResolvedValueOnce(
      Response.json({
        claims: [
          { id: 'ana', note: 'x' },
          { id: 7, note: 'x' },
        ],
      }),
    );
    expect(await catchFailure(acme('/claims', { answer: Claims }))).toMatchObject({
      code: 'UPSTREAM_UNAVAILABLE',
      fault: 'unreadable',
      reason: 'undeclared',
      status: 200,
    });
    expect(errors.mock.calls.map(([error]) => String(error))).toEqual([
      'ProjectError: A service answered what its call does not declare: /claims/*/id must be string.',
    ]);
    vi.restoreAllMocks();
  });

  it('waits no longer than the call allows, and stops with the request', async () => {
    const untilAborted: typeof fetch = async (_url, init) => {
      const { signal } = init ?? {};
      if (signal && !signal.aborted) {
        await once(signal, 'abort');
      }
      throw signal?.reason;
    };
    send.mockImplementation(untilAborted);
    expect(await catchFailure(acme('/claims', { timeoutMs: 5 }))).toMatchObject({
      code: 'UPSTREAM_TIMEOUT',
      fault: 'timeout',
    });
    const left = new AbortController();
    const call = acme('/claims', { signal: left.signal });
    left.abort(new DOMException('The caller left.', 'AbortError'));
    await expect(call).rejects.toThrow('The caller left.');
  });

  it('says when a write may have been done although nobody said so', async () => {
    const write = { method: 'POST', json: {} } as const;
    send.mockRejectedValueOnce(new TypeError('connection lost'));
    expect(await catchFailure(acme('/claims', write))).toMatchObject({
      code: 'OUTCOME_UNKNOWN',
      isOutcomeUnknown: true,
    });
    send.mockResolvedValueOnce(new Response(null, { status: 502 }));
    expect(await catchFailure(acme('/claims', write))).toMatchObject({ isOutcomeUnknown: true, status: 502 });
    send.mockResolvedValueOnce(new Response(null, { status: 422 }));
    expect(await catchFailure(acme('/claims', write))).toMatchObject({
      isOutcomeUnknown: false,
      status: 422,
    });
    send.mockResolvedValueOnce(new Response(null, { status: 502 }));
    expect(await catchFailure(acme('/claims/1', { method: 'DELETE' }))).toMatchObject({
      isOutcomeUnknown: false,
    });
  });
});
