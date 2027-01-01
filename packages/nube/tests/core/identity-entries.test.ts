import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from 'bun:test';

/** These callbacks run after the transport has classified a bearer token. */
import type { Static } from 'typebox';

import { defineAuth, readPrincipal } from '../../src';
import { apiKey, matchesSecret } from '../../src/api-key';
import { authJwt } from '../../src/auth-jwt';
import {
  checkTokenPolicy,
  createTokenAuthorization,
  isIssuerToken,
  refusalReason,
} from '../../src/core/identity/admission';
import type { TokenPolicy } from '../../src/core/identity/admission';
import type { Principal, Refused, TokenPrincipal } from '../../src/core/identity/principal';
import { nowMs } from '../../src/core/internal/clock';
import { v8Error } from '../v8-error';

const caller = {
  actorId: 'reader',
  organizationId: 'org_a',
  actorKind: 'service' as const,
  scopes: ['notes:notes:read'],
};
const claims = { sub: 'reader', client_id: 'client', org_id: 'org_a', permissions: caller.scopes };

describe('a secret somebody presents', () => {
  it.each([
    ['the secret itself', 'clinic_a-key', 'clinic_a-key', true],
    ['another of the same length', 'clinic_b-key', 'clinic_a-key', false],
    ['the start of it', 'clinic_', 'clinic_a-key', false],
    ['anything, while nobody filled in the binding', '', '', false],
  ])('%s', async (_, presented, secret, matches) => {
    expect(await matchesSecret(presented, secret)).toBe(matches);
  });
});

describe('API key grants', () => {
  it('skips unknown prefixes, keeps a caller thirty seconds and consults the authority every time for zero', async () => {
    const verify = vi.fn(() => caller);
    const context = { env: {} };
    const admit = apiKey({ prefix: 'test_', verify });
    expect(await admit('other', context)).toBeNull();
    expect(verify).not.toHaveBeenCalled();
    vi.useFakeTimers();
    try {
      await admit('test_one', context);
      vi.advanceTimersByTime(29_999);
      await admit('test_one', context);
      expect(verify).toHaveBeenCalledTimes(1);
      vi.advanceTimersByTime(1);
      await admit('test_one', context);
      expect(verify).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
    const fresh = apiKey({ prefix: 'test_', verify, cacheTtlMs: 0 });
    await fresh('test_one', context);
    await fresh('test_one', context);
    expect(verify).toHaveBeenCalledTimes(4);
  });

  it('asks once for many requests that bring a key at the same time', async () => {
    const answers = Promise.withResolvers<typeof caller>();
    const verify = vi.fn(() => answers.promise);
    const admit = apiKey({ verify });
    const context = { env: {} };
    const requests = Array.from({ length: 8 }, () => admit('one', context));
    await vi.waitFor(() => expect(verify).toHaveBeenCalled());
    answers.resolve(caller);
    const callers = await Promise.all(requests);
    expect(verify).toHaveBeenCalledTimes(1);
    expect(callers).toEqual(Array.from({ length: 8 }, () => ({ ...caller, credential: 'api_key' })));
    expect(new Set(callers).size).toBe(8);
  });

  it('never makes a request wait long for another, which may be cancelled and never answer', async () => {
    const verify = vi.fn().mockReturnValueOnce(Promise.withResolvers().promise).mockResolvedValue(caller);
    const admit = apiKey({ verify });
    const context = { env: {} };
    void admit('one', context);
    await vi.waitFor(() => expect(verify).toHaveBeenCalledTimes(1));
    const started = nowMs();
    expect(await admit('one', context)).toMatchObject(caller);
    expect(nowMs() - started).toBeLessThan(1500);
    expect(verify).toHaveBeenCalledTimes(2);
  });

  it('gives the refusal of one request to nobody else: each of the others asks', async () => {
    const verify = vi.fn(async () => null);
    const admit = apiKey({ verify });
    const context = { env: {} };
    const answers = await Promise.all([1, 2, 3].map(() => admit('one', context)));
    expect(answers).toEqual([null, null, null]);
    expect(verify).toHaveBeenCalledTimes(3);
  });

  it('bounds cached grants by time, key and environment and protects them from mutation', async () => {
    const verify = vi.fn(() => ({ ...caller, scopes: [...caller.scopes] }));
    const admit = apiKey({ cacheTtlMs: 500, verify });
    const context = { env: {} };
    vi.useFakeTimers();
    try {
      const grant = (await admit('one', context)) as TokenPrincipal;
      grant.scopes.push('notes:notes:write');
      expect(await admit('one', context)).toEqual({ ...caller, credential: 'api_key' });
      expect(verify).toHaveBeenCalledTimes(1);
      await admit('one', { env: {} });
      await admit('two', context);
      vi.advanceTimersByTime(501);
      await admit('one', context);
      expect(verify).toHaveBeenCalledTimes(4);
    } finally {
      vi.useRealTimers();
    }
  });

  it('says that its caller presented a key, unless verify says what else it is', async () => {
    const context = { env: {} };
    expect(await apiKey({ verify: () => caller })('one', context)).toMatchObject({ credential: 'api_key' });
    const machine = { ...caller, credential: 'machine' as const };
    expect(await apiKey({ verify: () => machine })('one', context)).toMatchObject({ credential: 'machine' });
  });

  it('never caches a denial, a refusal with its reason or a provider failure', async () => {
    const verify = vi
      .fn()
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ refused: 'revoked' })
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue(caller);
    const admit = apiKey({ cacheTtlMs: 100, verify });
    const context = { env: {} };
    expect(await admit('one', context)).toBeNull();
    expect(await admit('one', context)).toEqual({ refused: 'revoked' });
    await expect(admit('one', context)).rejects.toThrow('offline');
    expect(await admit('one', context)).toMatchObject(caller);
  });

  it('refuses to keep a caller for a time nobody chose', () => {
    for (const cacheTtlMs of [-1, 0.5, Number.NaN, 300_001]) {
      expect(() => apiKey({ cacheTtlMs, verify: () => caller })).toThrow(
        'apiKey: cacheTtlMs takes whole milliseconds, from 0 to 300000.',
      );
    }
  });
});

it('says what a client is that acts for itself, and nothing of a person, whose token does not say it', () => {
  expect(readPrincipal({ ...claims, sub: 'client' })).toMatchObject({
    actorKind: 'service',
    credential: 'machine',
  });
  expect(readPrincipal(claims)).not.toHaveProperty('credential');
});

it('writes out with words what the schema of a caller checks, field by field', () => {
  expectTypeOf<Principal>().toEqualTypeOf<Static<typeof Principal>>();
  expectTypeOf<TokenPrincipal>().toEqualTypeOf<Static<typeof TokenPrincipal>>();
  expectTypeOf<Refused>().toEqualTypeOf<Static<typeof Refused>>();
});

it('refuses an option no verifier has, and keeps the type of those it is given', () => {
  // @ts-expect-error -- the issuer is configuration.
  expect(() => defineAuth({ issuer: 'https://auth.example.test', principal: readPrincipal })).toThrow(
    /^defineAuth does not take issuer\. .* The issuer, its keys/v,
  );
  // @ts-expect-error -- it is called principal.
  expect(() => defineAuth({ principle: () => null })).toThrow(/^defineAuth does not take principle\./v);
  // @ts-expect-error -- a caller has an actorId.
  defineAuth({ principal: () => ({ ...caller, actorId: undefined }) });
  expect(defineAuth({ principal: () => caller }).principal()).toBe(caller);
  const { resourceMetadataUrl } = defineAuth({
    // Its parameters are typed, though the field takes a text too.
    resourceMetadataUrl: ({ request, surface }) => new URL(surface, request.url).href,
  });
  expect(resourceMetadataUrl).toBeTypeOf('function');
});

it('takes a reason written in the code, never a text read from a claim', () => {
  const written = defineAuth({
    principal: (signed) => (signed.tenant ? readPrincipal(signed) : { refused: 'tenant' }),
    apiKey: apiKey({ verify: async () => ({ refused: 'revoked' }) }),
  });
  expect(written.principal({})).toEqual({ refused: 'tenant' });
  // @ts-expect-error -- the value of a claim is no reason.
  defineAuth({ principal: (signed) => ({ refused: String(signed.tenant) }) });
});

it('reads the environment a package names, for a verifier several projects share', () => {
  interface IdentityEnv {
    IDENTITY_KEY: string;
  }
  const verifier = defineAuth<IdentityEnv>({
    apiKey: apiKey({ verify: (key, env) => (key === env.IDENTITY_KEY ? caller : null) }),
  });
  expect(verifier.apiKey).toBeTypeOf('function');
  // @ts-expect-error -- the package's environment has no such secret.
  defineAuth<IdentityEnv>({ apiKey: (_key, { env }) => env.OTHER_KEY });
  // @ts-expect-error -- it is called apiKey.
  expect(() => defineAuth<IdentityEnv>({ apikey: () => null })).toThrow(
    /^defineAuth does not take apikey\./v,
  );
});

it('narrows verified claims to selected OAuth clients and an explicit organization', () => {
  const principal = authJwt({ requireOrganization: true, clients: ['client'] });
  expect(principal(claims)).toMatchObject({
    organizationId: 'org_a',
    actorKind: 'user',
    scopes: caller.scopes,
  });
  expect(principal({ ...claims, org_id: undefined })).toBeNull();
  expect(principal({ ...claims, org_id: ' ' })).toBeNull();
  expect(principal({ ...claims, client_id: 'other' })).toBeNull();
  expect(principal({ ...claims, sub: undefined })).toBeNull();
});

it.each([undefined, null, 'client', ['client', '']])(
  'refuses a list of clients that is stated and is none: %j',
  (clients) => {
    expect(() => authJwt({ clients } as never)).toThrow(
      'authJwt: clients takes the client ids of the applications it admits.',
    );
    expect(authJwt({ clients: [] })(claims)).toBeNull();
    expect(authJwt({})(claims)).toMatchObject({ organizationId: 'org_a' });
  },
);

describe('a signed token', () => {
  const ISSUER = 'https://auth.example.test';
  /** What the log says of a mistake: a caller refused by one learns only that it was refused. */
  const mistakes: string[] = [];
  beforeEach(() => {
    mistakes.length = 0;
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation((thrown: Error) => {
      mistakes.push(String(thrown));
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });
  const segment = (part: object) =>
    new TextEncoder().encode(JSON.stringify(part)).toBase64({ alphabet: 'base64url', omitPadding: true });
  const token = `${segment({ alg: 'RS256' })}.${segment({ iss: ISSUER })}.c2ln`;
  const request = new Request('https://notes.example.test/api/v1/notes', {
    headers: { authorization: `Bearer ${token}` },
  });
  const context = { env: {}, request, surface: 'http' as const, applicationScopes: [] };
  const admit = async (policy: TokenPolicy, verify?: () => Promise<typeof claims>) =>
    await createTokenAuthorization({ issuer: ISSUER, ...policy }, verify, { basePath: '/api', others: [] })(
      request,
      { scope: 'notes:notes:read' },
      context,
    );

  it('answers the caller, told what the configuration expects, and its token can be forwarded', async () => {
    const accessToken = vi.fn(() => ({ ...caller, claims }));
    const outcome = await admit({ accessToken });
    expect(outcome).toMatchObject({ ok: true, value: { ...caller, claims } });
    expect(outcome.ok && isIssuerToken(outcome.value)).toBe(true);
    expect(accessToken).toHaveBeenCalledWith(token, {
      ...context,
      expected: { issuer: ISSUER, audience: ['https://notes.example.test/api'] },
    });
  });

  it('refuses a caller without the scope, an answer that is no caller and one it does not know', async () => {
    const answers = [{ ...caller, scopes: [] }, { ...caller, role: 'admin' }, null];
    const outcomes = await Promise.all(answers.map((answer) => admit({ accessToken: () => answer })));
    expect(outcomes.map((outcome) => !outcome.ok && outcome.error.code)).toEqual([
      'FORBIDDEN',
      'UNAUTHORIZED',
      'UNAUTHORIZED',
    ]);
    // Neither a scope nobody granted nor a caller nobody knows is a mistake of the project.
    expect(mistakes).toEqual([
      'ProjectError: A verified credential names what is no caller: /* must not be present.',
    ]);
  });

  it('keeps out of the log a reason that is no name, such as a value the token carries', async () => {
    const unnamed = ['user_01HZX3', 'ana@example.test', 'Ana Vega', 'acme-clinic', 'x'.repeat(33), '', 7];
    for (const refused of unnamed) {
      const outcome = await admit({ accessToken: () => ({ refused }) as never });
      expect(!outcome.ok && [outcome.error.code, refusalReason(outcome.error)]).toEqual([
        'UNAUTHORIZED',
        'caller',
      ]);
    }
    // A caller that is refused too is none, whatever it names.
    const both = await admit({ accessToken: () => ({ ...caller, refused: 'azp' }) as never });
    expect(!both.ok && refusalReason(both.error)).toBe('caller');
    expect(new Set(mistakes)).toEqual(
      new Set([
        'ProjectError: A credential is refused with no name of a reason: /refused must match pattern "^[a-z][a-z_]{0,31}$".',
        'ProjectError: A credential is refused with no name of a reason: /refused must be string.',
        'ProjectError: A credential is refused with no name of a reason: /* must not be present.',
      ]),
    );
  });

  it('says in the log why it admits nobody: the issuer has no keys, or principal breaks', async () => {
    const unreadable = await admit({}, () => Promise.reject(new TypeError('fetch failed')));
    expect(unreadable).toMatchObject({ ok: false, error: { code: 'UPSTREAM_UNAVAILABLE' } });
    const principal = (read: unknown): never => {
      throw v8Error('input.membership.role', read);
    };
    const broken = await admit({ principal }, async () => claims);
    expect(broken).toMatchObject({ ok: false, error: { code: 'UNAUTHORIZED' } });
    const unnamed = await admit(
      { principal: () => ({ ...caller, actorId: undefined }) as never },
      async () => claims,
    );
    expect(unnamed).toMatchObject({ ok: false, error: { code: 'UNAUTHORIZED' } });
    expect(mistakes).toEqual([
      'TypeError: Unexpected in admission. Its message is withheld, since it may hold data.',
      "TypeError: Cannot read properties of undefined (reading 'role')",
      'ProjectError: A verified credential names what is no caller: /actorId must be string.',
    ]);
  });

  it("gives way to a test's own issuer, and takes the place of principal and machine", async () => {
    const accessToken = vi.fn(() => null);
    expect(await admit({ accessToken }, async () => claims)).toMatchObject({ ok: true });
    expect(accessToken).not.toHaveBeenCalled();
    expect(() => checkTokenPolicy({ accessToken })).not.toThrow();
    expect(() => checkTokenPolicy({ accessToken, principal: () => null })).toThrow('leave out principal');
  });
});
