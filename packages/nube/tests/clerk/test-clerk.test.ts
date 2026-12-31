/**
 * `createTestClerk`: a project whose callers Clerk signs in, tested as it would test itself, with its own
 * `clerkAuth`.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';

import { defineAuth, defineErrors, defineHandler, nube, t } from '../../src';
import { bindRoute } from '../../src/bind';
import { clerkAuth, organizationFeatures } from '../../src/clerk';
import type { ClerkAuthSettings } from '../../src/clerk';
import { mcp } from '../../src/mcp';
import { createTestClerk, createTestHandler } from '../../src/testing';
import type { TestClerkOptions } from '../../src/testing';

interface Env {
  CLERK_SECRET_KEY: string;
}
const ORIGIN = 'https://notebook.example.test';
const ISSUER = 'https://clerk.example.test';
const NOTES_READ = 'notebook:notes:read';
const NOTES_WRITE = 'notebook:notes:write';
const PLANS_READ = 'notebook:care-plans:read';
const PLANS_WRITE = 'notebook:care-plans:write';
const OWN_TASKS = 'notebook:tasks:read:own';

/** Says who calls, and what they may do. */
const whoAmI = defineHandler({
  description: 'Say who calls.',
  permissions: [NOTES_READ],
  conditionalScopes: [NOTES_WRITE, PLANS_READ, PLANS_WRITE, OWN_TASKS],
  output: { caller: t.String(), scopes: t.String(), features: t.String() },
  mcp: 'get_me',
  handler({ principal: { actorKind, actorId, organizationId }, authority, claims }) {
    return {
      caller: `${authority?.credential}: ${actorKind} ${actorId} of ${organizationId} from ${authority?.clientId}`,
      scopes: authority?.scopes.join(' ') ?? '',
      features: organizationFeatures(claims).join(' '),
    };
  },
});

/** The project, with the issuer its `nube.config.ts` names and the settings of its `auth.ts`. */
const applicationOf = (
  settings: Omit<ClerkAuthSettings, 'secretKey'>,
  issuer = ISSUER,
  operation: object = whoAmI,
) => {
  const verifier = clerkAuth<Env>(({ CLERK_SECRET_KEY: secretKey }) => ({ ...settings, secretKey }));
  const base = nube<Env>({
    name: 'notebook',
    namespace: 'notebook',
    title: 'Notebook',
    version: '1',
    origin: ORIGIN,
    tokens: { issuer, ...defineAuth<Env>(verifier) },
    errors: defineErrors({}),
    externalScopes: ['directory:members:read', 'directory:notes:read'],
  });
  return base
    .mount(bindRoute(base, operation as typeof whoAmI, { method: 'GET', path: '/v1/me', name: 'getMe' }))
    .build();
};
const everyone = applicationOf({ sessions: {}, connect: {} });

/** Clerk, with a person who may read notes unless the test says otherwise. */
const clerkOf = (options: Partial<TestClerkOptions> = {}) => {
  const clerk = createTestClerk({ issuer: ISSUER, origin: ORIGIN, permissions: [NOTES_READ], ...options });
  vi.stubGlobal('fetch', clerk.fetch());
  return clerk;
};
const handlerOf = (app: typeof everyone, basePath = '/api') =>
  createTestHandler(app, { basePath, transports: [mcp({ scope: false })] });

/** What the HTTP API answers a caller: who they are, or its refusal. */
const callApi = async (
  token: string,
  app = everyone,
  { env = { CLERK_SECRET_KEY: 'sk_live_TEST' }, at = '/api' } = {},
) => {
  const headers = { authorization: `Bearer ${token}` };
  const response = await handlerOf(app, at)(new Request(`${ORIGIN}${at}/v1/me`, { headers }), env);
  const { code, ...body } = (await response.json()) as Record<string, string>;
  return code ? `${response.status} ${code}` : body;
};
/** What the MCP tool answers a caller, or the status of its refusal. */
const callTool = async (token: string, app = everyone) => {
  const request = new Request(`${ORIGIN}/mcp`, {
    method: 'POST',
    headers: {
      accept: 'application/json, text/event-stream',
      authorization: `Bearer ${token}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'get_me' } }),
  });
  const response = await handlerOf(app)(request, { CLERK_SECRET_KEY: 'sk_live_TEST' });
  return response.ok ? await response.text() : `${response.status}`;
};

const SESSION = `session: user user_TEST of org_TEST from ${ORIGIN}`;
const CONSENT = 'consent: user user_TEST of org_TEST from client_TEST';
const KEY = 'api_key: service org_TEST of org_TEST from ak_TEST';

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('clerkAuth', () => {
  it('refuses two scopes that are one permission when the application is built', () => {
    const asking = (scope: string) =>
      applicationOf(
        {},
        ISSUER,
        defineHandler({
          description: 'Say nothing.',
          permissions: [NOTES_READ],
          conditionalScopes: [scope],
          handler() {},
        }),
      );
    expect(() => asking('directory:members:read')).not.toThrow();
    expect(() => asking('directory:notes:read')).toThrow(
      'clerkAuth: notebook:notes:read and directory:notes:read are one Clerk permission, org:notes:read. Name the resource of one otherwise.',
    );
  });
});

describe('createTestClerk', () => {
  it('has a caller of each kind, whom the verifier of the project admits as who they are', async () => {
    const { session, consent, organizationKey } = clerkOf().tokens;
    expect(await callApi(session)).toEqual({ caller: SESSION, scopes: NOTES_READ, features: 'notes' });
    expect(await callApi(consent)).toEqual({ caller: CONSENT, scopes: NOTES_READ, features: '' });
    expect(await callApi(organizationKey)).toEqual({ caller: KEY, scopes: NOTES_READ, features: '' });
    expect(await callTool(consent)).toContain(CONSENT);
    expect(await callTool(organizationKey)).toContain(KEY);
    expect(await callTool(session)).toBe('401');
  });

  it('leaves the decision to the verifier of the project', async () => {
    const { tokens } = clerkOf({ clientId: 'client_OTHER' });
    const nobody = applicationOf({});
    expect(await callApi(tokens.session, nobody)).toBe('401 UNAUTHORIZED');
    expect(await callApi(tokens.consent, nobody)).toBe('401 UNAUTHORIZED');
    expect(await callApi(tokens.organizationKey, nobody)).toMatchObject({ caller: KEY });

    const some = applicationOf({ connect: { clients: ['client_LISTED'] } });
    expect(await callApi(tokens.consent, some)).toBe('401 UNAUTHORIZED');
    expect(await callApi(clerkOf({ clientId: 'client_LISTED' }).tokens.consent, some)).toMatchObject({
      caller: 'consent: user user_TEST of org_TEST from client_LISTED',
    });
  });

  it.each([
    ['nothing', []],
    ['another scope', [NOTES_WRITE]],
  ])('grants what the test says alone: %s', async (_name, permissions) => {
    const { session, consent, organizationKey } = clerkOf({ permissions }).tokens;
    for (const token of [session, consent, organizationKey]) {
      // oxlint-disable-next-line no-await-in-loop -- one caller at a time, so a failure says whose it is
      expect(await callApi(token)).toBe('403 FORBIDDEN');
    }
  });

  it('writes the scopes of a role as Clerk does, each feature with its own', async () => {
    const permissions = [OWN_TASKS, NOTES_READ, PLANS_WRITE];
    const { session, consent } = clerkOf({ permissions }).tokens;
    const answers = (await Promise.all([session, consent].map(async (token) => await callApi(token)))) as {
      scopes: string;
    }[];
    for (const { scopes } of answers) {
      expect(scopes.split(' ').toSorted()).toEqual(permissions.toSorted());
    }
    expect(answers[0]).toMatchObject({ features: 'tasks notes care_plans' });
  });

  it('signs a session when it is read, since it lives a minute', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'Temporal'] });
    const clerk = clerkOf();
    const { session, consent } = clerk.tokens;
    vi.advanceTimersByTime(120_000);
    expect(await callApi(session)).toBe('401 UNAUTHORIZED');
    expect(await callApi(clerk.tokens.session)).toMatchObject({ caller: SESSION });
    expect(await callApi(consent)).toMatchObject({ caller: CONSENT });
  });

  it('is another customer with another organization', async () => {
    const other = createTestClerk({
      issuer: ISSUER,
      origin: ORIGIN,
      permissions: [NOTES_READ],
      organizationId: 'org_OTHER',
    });
    const clerk = clerkOf();
    expect([clerk.organizationId, other.organizationId]).toEqual(['org_TEST', 'org_OTHER']);
    expect(await callApi(other.tokens.session)).toMatchObject({
      caller: `session: user user_TEST of org_OTHER from ${ORIGIN}`,
    });
    // Each one's Clerk knows its own organization alone.
    expect(await callApi(other.tokens.consent)).toBe('401 UNAUTHORIZED');
    expect(await callApi(other.tokens.organizationKey)).toBe('401 UNAUTHORIZED');
    vi.stubGlobal('fetch', other.fetch());
    expect(await callApi(other.tokens.organizationKey)).toMatchObject({
      caller: 'api_key: service org_OTHER of org_OTHER from ak_TEST',
    });
  });

  it('is a page of another site with another origin, and another instance with another issuer', async () => {
    const page = { issuer: ISSUER, origin: 'https://app.example.test', permissions: [NOTES_READ] };
    const { session } = createTestClerk(page).tokens;
    clerkOf();
    expect(await callApi(session)).toBe('401 UNAUTHORIZED');
    expect(await callApi(session, applicationOf({ sessions: { origins: [page.origin] } }))).toMatchObject({
      caller: 'session: user user_TEST of org_TEST from https://app.example.test',
    });
    const stranger = createTestClerk({ ...page, origin: ORIGIN, issuer: 'https://clerk.other.test' });
    expect(await callApi(stranger.tokens.session)).toBe('401 UNAUTHORIZED');
  });

  it('is for the resources the project serves, wherever it serves them', async () => {
    const at = '/rest';
    expect(await callApi(clerkOf().tokens.consent, everyone, { at })).toBe('401 UNAUTHORIZED');
    const { consent } = clerkOf({ audience: [`${ORIGIN}${at}`] }).tokens;
    expect(await callApi(consent, everyone, { at })).toMatchObject({ caller: CONSENT });
    expect(await callTool(consent)).toBe('401');
  });

  it.each([
    ['production', ISSUER, 'sk_live_TEST'],
    ['development', 'https://brave-otter-1.clerk.accounts.dev', 'sk_test_TEST'],
  ])('has the secret key of an instance of %s', async (_name, issuer, secret) => {
    const clerk = clerkOf({ issuer });
    expect(clerk.env).toEqual({ CLERK_SECRET_KEY: secret });
    const app = applicationOf({ connect: {} }, issuer);
    expect(await callApi(clerk.tokens.consent, app, { env: clerk.env })).toMatchObject({ caller: CONSENT });
  });

  it("answers nothing about anybody to another instance's secret key", async () => {
    vi.useFakeTimers({ toFake: ['setTimeout'] });
    const { tokens } = clerkOf();
    for (const token of [tokens.organizationKey, tokens.consent]) {
      const refused = callApi(token, everyone, { env: { CLERK_SECRET_KEY: 'sk_live_OTHER' } });
      // oxlint-disable-next-line no-await-in-loop -- one caller at a time, so a failure says whose it is
      await vi.runAllTimersAsync();
      // oxlint-disable-next-line no-await-in-loop -- as above
      expect(await refused).toBe('503 UPSTREAM_UNAVAILABLE');
    }
  });

  it('knows nothing of a key or a token it did not give', async () => {
    clerkOf();
    expect(await callApi('ak_unknown')).toBe('401 UNAUTHORIZED');
    expect(await callApi('oat_unknown')).toBe('401 UNAUTHORIZED');
  });

  it('says what Clerk was asked, and stops answering when the test says so', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout'] });
    const { tokens, asked, outage } = clerkOf();
    await callApi(tokens.session);
    expect(asked).toEqual([]);
    await callApi(tokens.organizationKey);
    await callApi(tokens.consent);
    expect(asked.toSorted()).toEqual([
      'GET /v1/organizations/org_TEST/memberships',
      'POST /v1/api_keys/verify',
      'POST /v1/oauth_applications/access_tokens/verify',
    ]);

    outage.isDown = true;
    const refused = callApi(tokens.organizationKey);
    await vi.runAllTimersAsync();
    expect(await refused).toBe('503 UPSTREAM_UNAVAILABLE');
    expect(await callApi(tokens.session)).toMatchObject({ caller: SESSION });
    outage.isDown = false;
    expect(await callApi(tokens.organizationKey)).toMatchObject({ caller: KEY });
  });

  it('leaves to others what `/clerk` does not ask, what the project asks Clerk too', async () => {
    const clerk = clerkOf();
    const answering = clerk.fetch(async (request) => new Response(`${request.url} ${await request.text()}`));
    const sent = { method: 'POST', body: 'Ana' };
    for (const url of ['https://api.clerk.com/v1/users/user_TEST/metadata', 'https://mail.example.test/']) {
      // oxlint-disable-next-line no-await-in-loop -- one address at a time, so a failure says which
      expect(await (await answering(url, sent)).text()).toBe(`${url} Ana`);
      // oxlint-disable-next-line no-await-in-loop -- the same address, with nobody else to answer
      await expect(clerk.fetch()(url, sent)).rejects.toThrow(TypeError);
    }
  });

  it('has no token of a machine, which calls with the key of its organization', () => {
    const { tokens } = clerkOf();
    expect(Object.keys(tokens)).toEqual(['session', 'consent', 'organizationKey']);
    // @ts-expect-error -- no such caller.
    expect(tokens.machine).toBeUndefined();
  });
});
