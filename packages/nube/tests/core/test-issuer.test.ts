import { afterEach, beforeEach, expect, it, vi } from 'bun:test';

/**
 * `createTestIssuer`: tokens the core verifies as it does those of any issuer, with no identity provider in
 * between.
 */
import { decodeJwt, decodeProtectedHeader } from 'jose';

import { defineAuth, defineErrors, defineHandler, nube, readPrincipal, t } from '../../src';
import type { TokenPolicy } from '../../src';
import { bindRoute } from '../../src/bind';
import { nowMs } from '../../src/core/internal/clock';
import { createTestHandler, createTestIssuer } from '../../src/testing';

const origin = 'https://notes.example.test';
const ISSUER = 'https://auth.example.test';
/** A person who may read, with the claim the verifier of this project asks for. */
const reader = {
  sub: 'person|1',
  client_id: 'client_web',
  org_id: 'org_1',
  tenant: 'one',
  aud: `${origin}/api`,
  scope: 'notes:notes:read',
};

const verifier = defineAuth({
  principal: (claims) => (claims.tenant === 'one' ? readPrincipal(claims) : { refused: 'tenant' }),
});
const whoAmI = defineHandler({
  description: 'Say who calls.',
  permissions: ['notes:notes:read'],
  output: { actorId: t.String() },
  handler: ({ principal: { actorId } }) => ({ actorId }),
});

/** The reasons the log says, one for each refusal. */
let reasons: string[] = [];
/** What the project answers a token: who called, or the code of its refusal and its reason. */
const asked = async (token: string, tokens: TokenPolicy = { issuer: ISSUER }): Promise<unknown> => {
  const base = nube({
    name: 'notes',
    namespace: 'notes',
    title: 'Notes',
    version: '1',
    origin,
    tokens: { ...tokens, ...verifier },
    errors: defineErrors({}),
  });
  const app = base.mount(bindRoute(base, whoAmI, { method: 'GET', path: '/v1/me', name: 'getMe' })).build();
  const request = new Request(`${origin}/api/v1/me`, { headers: { authorization: `Bearer ${token}` } });
  const response = await createTestHandler(app, { basePath: '/api' })(request, {});
  const { actorId, code } = (await response.json()) as Record<string, unknown>;
  return actorId ?? `${String(code)} ${reasons.at(-1)}`;
};

beforeEach(() => {
  reasons = [];
  vi.spyOn(console, 'warn').mockImplementation((line) => {
    reasons.push((JSON.parse(String(line)) as { reason: string }).reason);
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it.each([
  ['an issuer without a path', 'https://clerk.acme.example', undefined],
  ['an issuer that ends in a slash', 'https://acme.auth0.example/', undefined],
  ['an issuer with a path', 'https://login.acme.example/tenants/one', undefined],
  [
    'a project that states the usual address of the keys',
    'https://acme.auth0.example/',
    'https://acme.auth0.example/.well-known/jwks.json',
  ],
])('publishes its keys where Nube looks for them: %s', async (_name, issuer, jwksUri) => {
  const signer = createTestIssuer(issuer);
  vi.stubGlobal('fetch', signer.fetch());
  const tokens = { issuer, ...(jwksUri ? { jwksUri } : {}) };
  expect(await asked(signer.sign(reader), tokens)).toBe('person|1');
});

it('publishes them at the address the project and the test both state', async () => {
  const jwksUri = 'https://api.example.test/sso/jwks/client_web';
  const signer = createTestIssuer('https://api.example.test/sessions', { jwksUri });
  vi.stubGlobal('fetch', signer.fetch());
  const tokens = { issuer: signer.issuer, jwksUri };
  expect(await asked(signer.sign(reader), tokens)).toBe('person|1');
});

it('has the verifier of the project decide, and its log say why', async () => {
  const signer = createTestIssuer(ISSUER);
  const other = createTestIssuer('https://other.example.test');
  vi.stubGlobal('fetch', signer.fetch(other.fetch()));
  const refused: [token: string, answer: string][] = [
    [signer.sign({ ...reader, tenant: 'two' }), 'UNAUTHORIZED tenant'],
    [signer.sign({ ...reader, scope: 'notes:notes:write' }), 'FORBIDDEN scope'],
    [signer.sign({ ...reader, aud: `${origin}/mcp` }), 'UNAUTHORIZED aud'],
    [signer.sign({ ...reader, exp: Math.floor(nowMs() / 1000) - 60 }), 'UNAUTHORIZED exp'],
    [signer.sign({ ...reader, exp: undefined }), 'UNAUTHORIZED exp'],
    [other.sign(reader), 'UNAUTHORIZED iss'],
    [other.sign({ ...reader, iss: ISSUER }), 'UNAUTHORIZED signature'],
  ];
  for (const [token, answer] of refused) {
    expect(await asked(token)).toBe(answer);
  }
});

it('signs with the same keys in every test of a file, since Nube keeps those it read', async () => {
  const signer = createTestIssuer(ISSUER);
  vi.stubGlobal('fetch', signer.fetch());
  expect(await asked(signer.sign(reader))).toBe('person|1');
  expect(await asked(createTestIssuer(ISSUER).sign(reader))).toBe('person|1');
});

it('fills the claims and the header a test does not write', () => {
  vi.useFakeTimers({
    now: Temporal.Instant.from('2026-12-25T12:00:00Z').epochMilliseconds,
    toFake: ['Date', 'Temporal'],
  });
  const now = nowMs() / 1000;
  const signer = createTestIssuer(ISSUER);
  const token = signer.sign(reader);
  expect(decodeJwt(token)).toEqual({ ...reader, iss: ISSUER, iat: now, exp: now + 3600 });
  expect(decodeProtectedHeader(token)).toEqual({ alg: 'ES256', kid: 'test-key', typ: 'at+jwt' });
  const written = signer.sign({ sub: 'person|1', iat: undefined, exp: now + 60 }, { typ: 'JWT', cat: 'one' });
  expect(decodeJwt(written)).toEqual({ iss: ISSUER, sub: 'person|1', exp: now + 60 });
  expect(decodeProtectedHeader(written)).toEqual({ alg: 'ES256', kid: 'test-key', typ: 'JWT', cat: 'one' });
});

it('leaves every other request to the test, or fails it', async () => {
  const signer = createTestIssuer(ISSUER);
  const portal = signer.fetch(async (request) => new Response(await request.text()));
  const answer = await portal('https://portal.example.test/session', { method: 'POST', body: 'ana' });
  expect(await answer.text()).toBe('ana');
  await expect(signer.fetch()(`${ISSUER}/token`)).rejects.toThrow(
    `Nothing answers GET ${ISSUER}/token in this test.`,
  );
});
