/**
 * The application's rate limit: each admitted HTTP and MCP call asks the Workers rate limiting binding named by
 * `rateLimit.binding`, keyed by a digest of the verified organization and actor, and a refusal answers
 * `RATE_LIMITED` with `Retry-After` before the body is read or the operation runs.
 */
import { describe, expect, it, vi } from 'vite-plus/test';

import { t } from '../../src';
import { nube, registerOperation } from '../../src/core/application/builder';
import { defineErrors } from '../../src/core/errors/errors';
import { ok } from '../../src/core/errors/result';
import { mcp } from '../../src/mcp';
import { createTestHandler } from '../../src/testing';

const ORIGIN = 'https://notes.example.test';
const NOTES_READ = 'notes:notes:read';

/** The part of a Workers rate limiting binding the handler calls. */
interface Limiter {
  limit: (input: { key: string; delta?: number }) => Promise<{ success: boolean }>;
}
/** The bindings of the service under test. */
interface Env {
  LIMITER: Limiter;
}

/**
 * A limiter of `allowed` units, as Cloudflare's binding decides: a call succeeds while the count before it is
 * below the limit, adds its `delta` (1 by default) only when it succeeds, and each key and delta is recorded.
 */
const limiter = (allowed = Number.POSITIVE_INFINITY) => {
  const keys: string[] = [];
  const deltas: number[] = [];
  let count = 0;
  const binding: Limiter = {
    limit: vi.fn(async ({ key, delta = 1 }: { key: string; delta?: number }) => {
      keys.push(key);
      deltas.push(delta);
      const success = count < allowed;
      if (success) {
        count += delta;
      }
      return { success };
    }),
  };
  return { binding, keys, deltas };
};

/** A notes service with a rate limit, one read route that is also a tool, and a handler that counts its runs. */
const application = (retryAfter?: number) => {
  const runs = vi.fn();
  const app = registerOperation(
    nube<Env>({
      name: 'notes',
      namespace: 'notes',
      title: 'Notes',
      version: '1',
      origin: ORIGIN,
      tokens: { audience: `${ORIGIN}/mcp` },
      errors: defineErrors({}),
      rateLimit: retryAfter === undefined ? { binding: 'LIMITER' } : { binding: 'LIMITER', retryAfter },
    }),
    'listNotes',
    {
      scope: NOTES_READ,
      title: 'List notes',
      description: 'List the notes of the organization.',
      effect: 'read',
      input: t.Object({}, { additionalProperties: false }),
      output: t.Object({ count: t.Integer() }, { additionalProperties: false }),
      http: { method: 'GET', path: '/v1/notes' },
      openapi: true,
      mcp: { name: 'list_notes', idempotent: true },
    },
    async () => {
      runs();
      return ok({ count: 0 });
    }
  ).build();
  return { app, runs };
};

/** The claims each synthetic token stands for. */
const callers: Record<string, Record<string, unknown>> = {
  'ana-token': {
    sub: 'user_ana',
    client_id: 'client_app',
    org_id: 'org_acme',
    scope: `${NOTES_READ} notes:mcp:use`,
  },
  'ben-token': { sub: 'user_ben', client_id: 'client_app', org_id: 'org_acme', scope: NOTES_READ },
  'ana-elsewhere-token': {
    sub: 'user_ana',
    client_id: 'client_app',
    org_id: 'org_globex',
    scope: NOTES_READ,
  },
  'writer-token': {
    sub: 'user_ana',
    client_id: 'client_app',
    org_id: 'org_acme',
    scope: 'notes:notes:write',
  },
};

/** The handler of `app`, whose verifier answers the claims of the tokens above. */
const handlerOf = (app: ReturnType<typeof application>['app']) =>
  createTestHandler(app, {
    transports: [mcp()],
    verify: async (token) => callers[token] ?? null,
  });

/** A GET of the notes route with `token`, or none. */
const listNotes = (token?: string) =>
  new Request(`${ORIGIN}/v1/notes`, token ? { headers: { authorization: `Bearer ${token}` } } : {});

describe('rateLimit', () => {
  it('admits a call the binding admits', async () => {
    const { app, runs } = application();
    const { binding } = limiter();
    const response = await handlerOf(app)(listNotes('ana-token'), { LIMITER: binding });
    expect(response.status).toBe(200);
    expect(binding.limit).toHaveBeenCalledOnce();
    expect(runs).toHaveBeenCalledOnce();
  });

  it('answers RATE_LIMITED with Retry-After when the binding refuses, and never runs the operation', async () => {
    const { app, runs } = application();
    const { binding } = limiter(0);
    const response = await handlerOf(app)(listNotes('ana-token'), { LIMITER: binding });
    expect(response.status).toBe(429);
    expect(response.headers.get('content-type')).toBe('application/problem+json');
    expect(response.headers.get('retry-after')).toBe('60');
    expect(response.headers.get('x-request-id')).toMatch(/^[0-9a-f-]{36}$/);
    expect(((await response.json()) as { code: string }).code).toBe('RATE_LIMITED');
    expect(runs).not.toHaveBeenCalled();
  });

  it("sends the application's retryAfter as Retry-After", async () => {
    const { app } = application(5);
    const response = await handlerOf(app)(listNotes('ana-token'), { LIMITER: limiter(0).binding });
    expect(response.status).toBe(429);
    expect(response.headers.get('retry-after')).toBe('5');
  });

  it('keys the limit by a digest of the organization and actor, never their ids', async () => {
    const { app } = application();
    const { binding, keys } = limiter();
    const dispatch = handlerOf(app);
    for (const token of ['ana-token', 'ana-token', 'ben-token', 'ana-elsewhere-token']) {
      expect((await dispatch(listNotes(token), { LIMITER: binding })).status).toBe(200);
    }
    const [ana, again, ben, elsewhere] = keys;
    for (const key of keys) {
      expect(key).toMatch(/^[0-9a-f]{64}$/);
      for (const id of ['user_ana', 'user_ben', 'org_acme', 'org_globex']) {
        expect(key).not.toContain(id);
      }
    }
    // One bucket per caller: the same actor shares it, another actor or the same actor in another
    // organization has its own.
    expect(again).toBe(ana);
    expect(ben).not.toBe(ana);
    expect(elsewhere).not.toBe(ana);
  });

  it('asks the binding only for a verified caller with the scope', async () => {
    const { app, runs } = application();
    const { binding } = limiter();
    const dispatch = handlerOf(app);
    expect((await dispatch(listNotes(), { LIMITER: binding })).status).toBe(401);
    expect((await dispatch(listNotes('unknown-token'), { LIMITER: binding })).status).toBe(401);
    expect((await dispatch(listNotes('writer-token'), { LIMITER: binding })).status).toBe(403);
    expect(binding.limit).not.toHaveBeenCalled();
    expect(runs).not.toHaveBeenCalled();
  });

  it('never limits the liveness check or the contract', async () => {
    const { app } = application();
    const { binding } = limiter(0);
    const dispatch = handlerOf(app);
    expect((await dispatch(new Request(`${ORIGIN}/health`), { LIMITER: binding })).status).toBe(200);
    expect((await dispatch(new Request(`${ORIGIN}/openapi.json`), { LIMITER: binding })).status).toBe(200);
    expect(binding.limit).not.toHaveBeenCalled();
  });

  it('fails closed when the binding throws', async () => {
    const { app, runs } = application();
    const failing: Limiter = {
      limit: async () => {
        throw new Error('The rate limiter is unavailable.');
      },
    };
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      const response = await handlerOf(app)(listNotes('ana-token'), { LIMITER: failing });
      expect(response.status).toBe(500);
      expect(((await response.json()) as { code: string }).code).toBe('INTERNAL_ERROR');
      expect(runs).not.toHaveBeenCalled();
    } finally {
      quiet.mockRestore();
    }
  });

  it('counts each message of an MCP batch in one weighted call, and refuses the whole batch over the limit', async () => {
    const { app, runs } = application();
    const call = (id: number) => ({
      jsonrpc: '2.0',
      id,
      method: 'tools/call',
      params: { name: 'list_notes', arguments: {} },
    });
    const batch = () =>
      new Request(`${ORIGIN}/mcp`, {
        method: 'POST',
        headers: {
          authorization: 'Bearer ana-token',
          'content-type': 'application/json',
          accept: 'application/json, text/event-stream',
        },
        body: JSON.stringify([call(1), call(2), call(3)]),
      });
    // The request is admitted as one, then the two messages it carries beyond the first in one call of delta 2.
    const refusing = limiter(1);
    const refused = await handlerOf(app)(batch(), { LIMITER: refusing.binding });
    expect(refused.status).toBe(429);
    expect(refused.headers.get('retry-after')).toBe('60');
    expect(refusing.deltas).toEqual([1, 2]);
    expect(runs).not.toHaveBeenCalled();
    // Within the limit, the whole batch was admitted before any of its messages ran.
    const admitting = limiter(3);
    await handlerOf(app)(batch(), { LIMITER: admitting.binding });
    expect(admitting.deltas).toEqual([1, 2]);
    expect(new Set(admitting.keys).size).toBe(1);
  });

  /** A service that knows the keys that start by `sk_known`, asked with a key from an address. */
  const keyed = (allowed: number) => {
    const { app } = application();
    const revoked = new Set<string>();
    const asked = vi.fn((key: string) => key.startsWith('sk_known') && !revoked.has(key));
    const caller = { actorKind: 'service' as const, organizationId: 'org_acme', scopes: [NOTES_READ] };
    const apiKey = async (key: string) => (asked(key) ? { ...caller, actorId: key } : null);
    const dispatch = createTestHandler(
      { ...app, tokens: { ...app.tokens, apiKey } },
      { transports: [mcp()] }
    );
    const { binding, deltas } = limiter(allowed);
    const from = async (address: string, key: string) => {
      const headers = { authorization: `Bearer ${key}`, 'cf-connecting-ip': address };
      return (await dispatch(new Request(`${ORIGIN}/v1/notes`, { headers }), { LIMITER: binding })).status;
    };
    return { asked, deltas, from, revoked };
  };

  it('makes an address that invents keys wait, and never counts a known one', async () => {
    const { asked, deltas, from } = keyed(6);
    expect(await from('2001:db8:1:2::a', 'sk_known')).toBe(200);
    expect(deltas).toEqual([1]);
    const answers: number[] = [];
    for (let attempt = 0; attempt < 8; attempt++) {
      // Another address of the same network is the same customer.
      answers.push(await from(`2001:db8:1:2::${attempt}`, `sk_invented_${attempt}`));
    }
    expect(answers).toEqual([401, 401, 401, 401, 401, 401, 429, 429]);
    expect(asked).toHaveBeenCalledTimes(7);
    expect(await from('2001:db8:1:3::a', 'sk_known')).toBe(429);
  });

  it('admits a key it admitted before while its address waits, until the key is refused', async () => {
    const { asked, from, revoked } = keyed(5);
    const address = '192.0.2.7';
    // The caller's own limit has another key than its address, and this limiter counts both together.
    expect(await from(address, 'sk_known_ana')).toBe(200);
    for (const key of ['sk_invented_1', 'sk_invented_2', 'sk_invented_3']) {
      // oxlint-disable-next-line no-await-in-loop -- one after another, as one address presents them.
      expect(await from(address, key)).toBe(401);
    }
    expect(await from(address, 'sk_known_ana')).toBe(200);
    // Over the limit: the address waits from here, and a key nobody admitted yet is not looked at.
    expect(await from(address, 'sk_invented_4')).toBe(401);
    asked.mockClear();
    expect(await from(address, 'sk_known_eva')).toBe(429);
    expect(asked).not.toHaveBeenCalled();
    revoked.add('sk_known_ana');
    expect(await from(address, 'sk_known_ana')).toBe(429);
  });

  it('asks nobody about a caller over the limit that it admitted before', async () => {
    const { asked, deltas, from } = keyed(2);
    expect(await from('192.0.2.7', 'sk_known')).toBe(200);
    expect(await from('192.0.2.7', 'sk_known')).toBe(200);
    expect(deltas).toEqual([1, 1]);
    expect(asked).toHaveBeenCalledTimes(2);
    expect(await from('192.0.2.7', 'sk_known')).toBe(429);
    expect(asked).toHaveBeenCalledTimes(2);
  });

  it('still verifies a caller within the limit on every call, and forgets one that is refused', async () => {
    const { asked, deltas, from, revoked } = keyed(10);
    expect(await from('192.0.2.7', 'sk_known')).toBe(200);
    revoked.add('sk_known');
    expect(await from('192.0.2.7', 'sk_known')).toBe(401);
    expect(asked).toHaveBeenCalledTimes(2);
    // The admitted call, the refused one, and the address that presented a refused key.
    expect(deltas).toEqual([1, 1, 1]);
    expect(await from('192.0.2.7', 'sk_known')).toBe(401);
    // Nobody known any more: its address alone is counted.
    expect(deltas).toHaveLength(4);
  });

  it('never counts nor makes wait the address that Workers of other zones share', async () => {
    const { deltas, from } = keyed(1);
    for (const key of ['sk_invented_1', 'sk_invented_2', 'sk_invented_3']) {
      // oxlint-disable-next-line no-await-in-loop -- one after another, as a gateway forwards them.
      expect(await from('2a06:98c0:3600::103', key)).toBe(401);
    }
    expect(deltas).toEqual([]);
    expect(await from('2a06:98c0:3600::103', 'sk_known')).toBe(200);
  });

  it('names the operation a credential is presented for, however its path is written', async () => {
    const { app } = application();
    const seen: unknown[] = [];
    const apiKey = async (_key: string, { operation }: { operation?: string }) => {
      seen.push(operation);
      return null;
    };
    const dispatch = createTestHandler(
      { ...app, tokens: { ...app.tokens, apiKey } },
      { transports: [mcp()] }
    );
    for (const path of ['/v1/notes', '/v1/note%73', '/mcp']) {
      await dispatch(new Request(`${ORIGIN}${path}`, { headers: { authorization: 'Bearer sk_1' } }), {
        LIMITER: limiter().binding,
      });
    }
    expect(seen).toEqual(['listNotes', 'listNotes', undefined]);
  });
});
