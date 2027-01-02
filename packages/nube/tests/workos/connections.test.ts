/**
 * What an organization connected at a provider: which account a call uses, and which login may be used for
 * it.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';

import { OperationError } from '../../src';
import { t } from '../../src/schemas';
import { createPage } from '../../src/testing/workos';
import { workosConnections, workosLogins } from '../../src/workos';

const ACME = 'org_ACME';
const env = { KEY: 'sk_worker' };
const Login = t.Object({ username: t.String(), password: t.String({ secret: true }) });
const errors = {
  CONNECTION_NOT_FOUND: () => new Error('CONNECTION_NOT_FOUND'),
  CONNECTION_REQUIRED: () => new Error('CONNECTION_REQUIRED'),
};
const logins = workosLogins({
  provider: 'acme',
  apiKey: ({ KEY }: typeof env) => KEY,
  login: Login,
  identity: (organizationId, { username }) => ['acme', organizationId, username],
});

const connected = (id: string, externalId: string, changes: object = {}) => ({
  id,
  external_id: externalId,
  organization_id: ACME,
  resource_type_slug: 'integration',
  updated_at: '2026-12-01T10:00:00.000Z',
  ...changes,
});
/** What WorkOS holds, and every path it was asked. */
let resources: ReturnType<typeof connected>[];
let vault: Map<string, object>;
let asked: URL[];
/** The statuses it answers instead, in order. */
let failures: number[];

/** Seals a login as the service that connects an account does. */
const seal = async (key: string, username: string, changes: object = {}) => {
  const proof = await logins.verified(ACME, { username, password: 'secret' });
  const name = `acme-${ACME}${key}`;
  const context = { organization_id: ACME, account: proof.account };
  const metadata = { context, version_id: 'version_1', updated_at: '2026-12-01T10:00:00.000Z' };
  vault.set(name, { id: `object${key}`, name, value: JSON.stringify(proof), metadata, ...changes });
  return proof;
};

const answerPath = (url: URL): Response => {
  if (url.pathname === '/authorization/resources') {
    const query = new URLSearchParams(url.searchParams);
    query.set('limit', '2');
    return Response.json(createPage(resources, query));
  }
  const stored = vault.get(decodeURIComponent(url.pathname.replace('/vault/v1/kv/name/', '')));
  return stored ? Response.json(stored) : new Response(null, { status: 404 });
};

beforeEach(() => {
  resources = [connected('resource_1', 'acme')];
  vault = new Map();
  asked = [];
  failures = [];
  vi.useFakeTimers({ toFake: ['setTimeout'] });
  vi.stubGlobal('fetch', (input: string, init: RequestInit) => {
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer sk_worker');
    asked.push(new URL(input));
    const status = failures.shift();
    return Promise.resolve(status ? new Response(null, { status }) : answerPath(new URL(input)));
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

/** A cache of the kind Workers KV is. */
const workersKv = () => {
  const kept = new Map<string, string>();
  const namespace = {
    get: vi.fn(async (name: string) => kept.get(name) ?? null),
    put: vi.fn(async (name: string, text: string) => {
      kept.set(name, text);
    }),
  };
  return { kept, namespace, cache: () => namespace as unknown as KVNamespace };
};
/** What a promise was refused with. */
const refusal = async (answer: Promise<unknown>): Promise<unknown> => {
  try {
    return await answer;
  } catch (error) {
    return error;
  }
};

describe('workosConnections', () => {
  const connections = workosConnections({ provider: 'acme', apiKey: ({ KEY }: typeof env) => KEY });

  it('lists what the organization has at this provider, page by page, and nothing else', async () => {
    resources = [
      connected('resource_1', 'acme'),
      connected('resource_3', 'acme-records'),
      connected('resource_4', 'acme', { organization_id: 'org_OTHER' }),
      connected('resource_5', 'acme', { resource_type_slug: 'project' }),
      connected('resource_6', 'other'),
      connected('not an id', 'acme'),
      connected('resource_2', 'acme.0123456789abcdef'),
    ];
    const found = await connections.of(env, ACME).list();
    expect(found.map(({ id, key }) => [id, key])).toEqual([
      ['resource_1', ''],
      ['resource_2', '.0123456789abcdef'],
    ]);
    expect(asked).toHaveLength(4);
    expect(Object.fromEntries(asked[0]?.searchParams ?? [])).toEqual({
      organization_id: ACME,
      resource_type_slug: 'integration',
      order: 'desc',
      limit: '100',
    });
  });

  it('chooses the one a call names or the only one, and lets the caller choose among several', async () => {
    const own = connections.of(env, ACME);
    expect(await own.choose(undefined, errors)).toMatchObject({ id: 'resource_1' });
    await expect(own.choose('resource_2', errors)).rejects.toThrow('CONNECTION_NOT_FOUND');
    resources.push(connected('resource_2', 'acme.0123456789abcdef'));
    await expect(own.choose(undefined, errors)).rejects.toThrow('CONNECTION_REQUIRED');
    expect(await own.choose('resource_2', errors)).toMatchObject({ key: '.0123456789abcdef' });
    resources = [];
    await expect(own.choose(undefined, errors)).rejects.toThrow('CONNECTION_NOT_FOUND');
  });

  it('remembers for a minute what is connected, never that nothing is, and asks WorkOS for what is current', async () => {
    const { kept, namespace, cache } = workersKv();
    const own = workosConnections({ provider: 'acme', apiKey: () => 'sk_worker', cache }).of(env, ACME);
    resources = [];
    expect(await own.list()).toEqual([]);
    expect(namespace.put).not.toHaveBeenCalled();
    resources = [connected('resource_1', 'acme')];
    await own.list();
    expect(namespace.put).toHaveBeenCalledWith(`integration:acme:${ACME}`, expect.any(String), {
      expirationTtl: 60,
    });
    resources = [];
    asked = [];
    expect(await own.list()).toHaveLength(1);
    expect(asked).toEqual([]);
    expect(await own.current('resource_1')).toBeUndefined();
    kept.set(`integration:acme:${ACME}`, 'not what this version wrote');
    expect(await own.list()).toEqual([]);
  });

  it('works without a cache that fails', async () => {
    const { namespace, cache } = workersKv();
    namespace.get.mockRejectedValue(new Error('down'));
    namespace.put.mockRejectedValue(new Error('down'));
    const own = workosConnections({ provider: 'acme', apiKey: () => 'sk_worker', cache });
    expect(await own.of(env, ACME).list()).toHaveLength(1);
  });

  it('asks again what WorkOS did not answer, and never reads an outage as nothing connected', async () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
    failures = [503, 429];
    const answered = connections.of(env, ACME).list();
    await vi.runAllTimersAsync();
    expect(await answered).toHaveLength(1);
    expect(logged).not.toHaveBeenCalled();
    failures = [503, 500, 401];
    asked = [];
    const failed = refusal(connections.of(env, ACME).choose(undefined, errors));
    await vi.runAllTimersAsync();
    expect(await failed).toBeInstanceOf(OperationError);
    expect(await failed).toMatchObject({ code: 'UPSTREAM_UNAVAILABLE' });
    expect(asked).toHaveLength(3);
    // Its caller learns only that a service is unavailable: the log says which, and what to look at.
    expect(logged.mock.calls.map(String)).toEqual([
      'ProjectError: api.workos.com answered 401. Check the credential this Worker sends it.',
    ]);
  });
});

describe('workosLogins', () => {
  it('names an account by what a new password keeps, in one organization', async () => {
    const { account } = await logins.verified(ACME, { username: 'ana', password: 'one' });
    expect(account).toMatch(/^[0-9a-f]{64}$/v);
    expect(await logins.verified(ACME, { username: 'ana', password: 'two' })).toMatchObject({ account });
    const another = await logins.verified('org_OTHER', { username: 'ana', password: 'one' });
    expect(another.account).not.toBe(account);
    expect(logins.VerifiedLogin).toMatchObject({
      additionalProperties: false,
      required: ['account', 'login'],
    });
  });

  it('reads the login of a connection, and says when it was sealed again', async () => {
    const { account, login } = await seal('', 'ana');
    const own = logins.of(env, ACME);
    const first = await own.login(await own.choose(undefined, errors));
    expect(first).toEqual({ account, login, revision: ['object', 'version_1'] });
    vault.set(`acme-${ACME}`, {
      ...vault.get(`acme-${ACME}`),
      metadata: { context: { organization_id: ACME, account }, updated_at: '2026-12-02T10:00:00.000Z' },
    });
    expect(await own.login({ key: '' })).toMatchObject({ revision: ['object', '2026-12-02T10:00:00Z'] });
    vault.set(`acme-${ACME}`, {
      ...vault.get(`acme-${ACME}`),
      metadata: {
        context: { organization_id: ACME, account },
        version_id: '',
        updated_at: '2026-12-03T10:00:00.000Z',
      },
    });
    expect(await own.login({ key: '' })).toMatchObject({ revision: ['object', '2026-12-03T10:00:00Z'] });
    expect(await own.login({ key: '.0123456789abcdef' })).toBeUndefined();
  });

  it.each<[string, (sealed: { value: string; metadata: { context: object } }) => object]>([
    ['another name', () => ({ name: 'acme-org_OTHER' })],
    ['no JSON', () => ({ value: 'secret' })],
    ['another login', () => ({ value: JSON.stringify({ account: 'a'.repeat(64), login: { username: 1 } }) })],
    ['a login of another account', ({ value }) => ({ value: value.replace('"ana"', '"ben"') })],
    [
      'another organization',
      ({ metadata }) => ({
        metadata: { ...metadata, context: { ...metadata.context, organization_id: 'org_OTHER' } },
      }),
    ],
    [
      'another account beside it',
      ({ metadata }) => ({ metadata: { ...metadata, context: { ...metadata.context, account: 'b' } } }),
    ],
    ['nothing sealed beside it', () => ({ metadata: null })],
  ])('refuses a login sealed with %s, without saying what it holds', async (_, change) => {
    await seal('', 'ana');
    const name = `acme-${ACME}`;
    const sealed = vault.get(name) as { value: string; metadata: { context: object } };
    vault.set(name, { ...sealed, ...change(sealed) });
    const failure = await refusal(logins.of(env, ACME).login({ key: '' }));
    expect(failure).toBeInstanceOf(TypeError);
    expect(String(failure)).not.toContain('secret');
  });

  it('finds the connection a login opens, or the one connecting it would make', async () => {
    const own = logins.of(env, ACME);
    const { account: ana } = await seal('', 'ana');
    const { account: ben } = await logins.verified(ACME, { username: 'ben', password: 'x' });
    const key = `.${ben.slice(0, 16)}`;
    expect(await own.opened(ana)).toMatchObject({ id: 'resource_1', key: '' });
    expect(await own.opened(ben)).toEqual({ id: null, key });
    resources.push(connected('resource_2', `acme${key}`));
    expect(await own.opened(ben)).toMatchObject({ id: 'resource_2', key });
    resources = [];
    expect(await own.opened(ben)).toEqual({ id: null, key: '' });
  });

  it('connects another account beside a first one whose login cannot be read', async () => {
    const own = logins.of(env, ACME);
    await seal('', 'ana');
    vault.set(`acme-${ACME}`, { ...vault.get(`acme-${ACME}`), value: 'no login' });
    const { account } = await logins.verified(ACME, { username: 'ben', password: 'x' });
    expect(await own.opened(account)).toEqual({ id: null, key: `.${account.slice(0, 16)}` });
  });
});
