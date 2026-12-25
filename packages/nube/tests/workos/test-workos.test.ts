/** `createTestWorkos`: a service whose callers and accounts WorkOS keeps, tested as a project would, without a network. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';

import { defineErrors, defineHandler, nube, t } from '../../src';
import { bindRoute } from '../../src/bind';
import { createTestHandler, createTestWorkos } from '../../src/testing';
import { ConnectionId, workosAuth, workosLogins } from '../../src/workos';

interface Env {
  WORKOS_API_KEY: string;
}
const ORIGIN = 'https://orders.example.test';
const ORDERS_READ = 'orders:orders:read';
const env: Env = { WORKOS_API_KEY: 'sk_worker' };
const Login = t.Object({ username: t.String(), password: t.String({ secret: true }) });
const logins = workosLogins<typeof Login, Env>({
  provider: 'acme',
  apiKey: ({ WORKOS_API_KEY }) => WORKOS_API_KEY,
  login: Login,
  identity: (organizationId, { username }) => ['acme', organizationId, username],
});
/** Signs in to the portal with the login of an account, and says who called and as whom. */
const listOrders = defineHandler({
  operationId: 'listOrders',
  description: 'List the orders of an account.',
  permissions: [ORDERS_READ],
  input: { connectionId: t.Optional(ConnectionId) },
  output: { calledBy: t.String(), signedInAs: t.String() },
  async handler({ input, principal, errors }) {
    const own = logins.of(env, principal.organizationId);
    const connection = await own.choose(input.connectionId, {
      CONNECTION_NOT_FOUND: errors.FORBIDDEN,
      CONNECTION_REQUIRED: errors.INVALID_INPUT,
    });
    const sealed = await own.login(connection);
    const portal = await fetch('https://portal.example.test/session', {
      method: 'POST',
      body: JSON.stringify(sealed?.login),
    });
    return { calledBy: principal.actorId, signedInAs: await portal.text() };
  },
});

const base = nube<Env>({
  name: 'orders',
  namespace: 'orders',
  title: 'Orders',
  version: '1',
  origin: ORIGIN,
  tokens: {
    issuer: 'https://auth.example.test',
    ...workosAuth<Env>(({ WORKOS_API_KEY }) => ({ apiKey: WORKOS_API_KEY })),
  },
  errors: defineErrors({}),
});
const app = base
  .mount(bindRoute(base, listOrders, { method: 'GET', path: '/v1/orders', name: 'listOrders' }))
  .build();

/** The portal, which answers the name and the password it was sent. */
const portal = async (request: Request): Promise<Response> => {
  const { username, password } = (await request.json()) as { username: string; password: string };
  return new Response(`${username}:${password}`);
};

let workos: ReturnType<typeof createTestWorkos>;
const list = async (token: string, query = '') => {
  const handler = createTestHandler(app, { basePath: '/api', verify: workos.verify });
  const request = new Request(`${ORIGIN}/api/v1/orders${query}`, {
    headers: { authorization: `Bearer ${token}` },
  });
  const response = await handler(request, env);
  const { code, ...body } = (await response.json()) as Record<string, unknown>;
  return code ? `${response.status} ${String(code)}` : body;
};

beforeEach(() => {
  workos = createTestWorkos({ permissions: [ORDERS_READ] });
  vi.stubGlobal('fetch', workos.fetch(portal));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('createTestWorkos', () => {
  it('admits every kind of caller, each as who it is', async () => {
    await workos.connect(logins, { username: 'ana', password: 'first' });
    const { session, consent, machine, organizationKey, userKey } = workos.tokens;
    const seen = await Promise.all(
      [session, consent, machine, organizationKey, userKey].map(async (token) => await list(token))
    );
    expect(seen).toEqual(
      ['user_TEST', 'user_TEST', 'client_ROBOT', 'org_TEST', 'user_TEST'].map((calledBy) => ({
        calledBy,
        signedInAs: 'ana:first',
      }))
    );
    expect(
      await list(createTestWorkos({ permissions: [], organizationId: 'org_OTHER' }).tokens.session)
    ).toBe('401 UNAUTHORIZED');
    expect(await list('sk_test_unknown')).toBe('401 UNAUTHORIZED');
  });

  it('grants what the test says alone', async () => {
    workos = createTestWorkos({ permissions: ['orders:orders:write'] });
    vi.stubGlobal('fetch', workos.fetch());
    const { session, userKey } = workos.tokens;
    expect(await list(session)).toBe('403 FORBIDDEN');
    expect(await list(userKey)).toBe('403 FORBIDDEN');
  });

  it('keeps the accounts an organization connects, and seals a new password over the old one', async () => {
    const { session } = workos.tokens;
    expect(await list(session)).toBe('403 FORBIDDEN');
    const first = await workos.connect(logins, { username: 'ana', password: 'first' });
    const second = await workos.connect(logins, { username: 'eva', password: 'other' });
    expect(await list(session)).toBe('400 INVALID_INPUT');
    expect(await list(session, `?connectionId=${second}`)).toMatchObject({ signedInAs: 'eva:other' });

    const own = logins.of(env, workos.organizationId);
    const before = await own.login({ key: '' });
    expect(await workos.connect(logins, { username: 'ana', password: 'changed' })).toBe(first);
    const after = await own.login({ key: '' });
    expect(after?.login.password).toBe('changed');
    expect(after?.revision).not.toEqual(before?.revision);

    expect(workos.disconnect(second)).toBe(true);
    expect(await list(session)).toMatchObject({ signedInAs: 'ana:changed' });
  });

  it('says what WorkOS was asked, and stops answering when the test says so', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout'] });
    await workos.connect(logins, { username: 'ana', password: 'first' });
    await list(workos.tokens.session);
    expect(workos.asked).toEqual(['GET /authorization/resources', 'GET /vault/v1/kv/name/acme-org_TEST']);

    workos.outage.isDown = true;
    const refused = list(workos.tokens.session);
    await vi.runAllTimersAsync();
    expect(await refused).toBe('503 UPSTREAM_UNAVAILABLE');
  });

  it('pages a list as WorkOS does, whose next page is in `after` only when the question states the order', async () => {
    const connect = async (username: string) =>
      await workos.connect(logins, { username, password: 'secret' });
    const [ana, eva, luis] = [await connect('ana'), await connect('eva'), await connect('luis')];
    const page = async (query: string) => {
      const answer = await workos.fetch()(`https://api.workos.com/authorization/resources?limit=2${query}`);
      const { data, list_metadata: cursors } = (await answer.json()) as {
        data: { id: string }[];
        list_metadata: object;
      };
      return { ids: data.map(({ id }) => id), cursors };
    };
    expect(await page('&order=desc')).toEqual({ ids: [luis, eva], cursors: { before: null, after: eva } });
    expect(await page(`&order=desc&after=${eva}`)).toEqual({
      ids: [ana],
      cursors: { before: null, after: null },
    });
    expect(await page('')).toEqual({ ids: [luis, eva], cursors: { before: eva, after: null } });
    expect(await page(`&before=${eva}`)).toEqual({ ids: [ana], cursors: { before: null, after: null } });
  });

  it('refuses a request nobody answers, as a missing network does', async () => {
    const alone = workos.fetch();
    await expect(alone('https://portal.example.test/')).rejects.toThrow(TypeError);
  });
});
