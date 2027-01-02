/**
 * `auth0Policy` against a stand-in for a store of Auth0 FGA: what it sends, what a store of several
 * organizations answers one of them, and that only a plain decision is one.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';

import type { AccessContext } from '../../src';
import { auth0Policy } from '../../src/auth0';
import type { Auth0PolicySettings } from '../../src/auth0';
import { createTestAuth0 } from '../../src/testing';

type Env = ReturnType<typeof createTestAuth0>['env'];
const ANA = 'auth0|ANA';
const LUIS = 'auth0|LUIS';
const EVA = 'auth0|EVA';
const roles = {
  director: ['organization:invite'],
  'workspace-admin': ['workspace:read', 'project:read', 'project:share'],
  'project-editor': ['project:read', 'project:edit'],
  'project-viewer': ['project:read'],
  // A role may be named like a type.
  user: ['project:read'],
  'folder-reader': ['folder:read'],
};
const projectRoles = ['project-editor', 'project-viewer'];
const sales = { type: 'workspace', id: 'sales' };
const atlas = { type: 'project', id: 'atlas' };
const acme = { type: 'organization', id: 'org_ACME' };
/** What `policy.ts` says each type may be in, as the core tells it. */
const parents = {
  workspace: ['organization'],
  project: ['workspace', 'folder'],
  folder: ['organization', 'folder', 'project'],
  note: [],
};

let auth0: ReturnType<typeof createTestAuth0>;
/** Each request a store received: its address and its body. */
let sent: { url: string; authorization: string | null; body: Record<string, unknown> }[];
/** What answers in place of the stand-in, when it answers something. */
let instead: (url: string) => Response | undefined;
beforeEach(() => {
  sent = [];
  instead = () => undefined;
  auth0 = createTestAuth0({
    issuer: 'https://auth.example.test/',
    origin: 'https://projects.example.test',
    permissions: [],
    organizationId: 'org_ACME',
    roles,
  });
  const answer = auth0.fetch();
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    sent.push({
      url: request.url,
      authorization: request.headers.get('authorization'),
      body: JSON.parse((await request.clone().text()) || '{}'),
    });
    return instead(request.url) ?? (await answer(request));
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

/** A new request's context. */
const createContext = (actorId = ANA, organizationId = 'org_ACME'): AccessContext<Env> => ({
  env: auth0.env,
  principal: {
    actorId,
    actorKind: actorId.includes('|') ? 'user' : 'service',
    organizationId,
    requestId: '0190f1a2-7b3c-7d4e-8f5a-6b7c8d9e0f1a',
  },
  claims: {},
  signal: new AbortController().signal,
});
const createProvider = (changes: Partial<Auth0PolicySettings> = {}) =>
  auth0Policy<Env>((env) => ({
    url: env.FGA_API_URL,
    storeId: env.FGA_STORE_ID,
    clientId: env.FGA_CLIENT_ID,
    clientSecret: env.FGA_CLIENT_SECRET,
    ...changes,
  }));
/** A question, whose subject the context says. */
const asking = (name: string, resource: { type: string; id: string }) => ({
  subject: { type: 'user', id: ANA },
  action: { name },
  resource,
});
const listing = (type: string, parent?: { type: string; id: string }) => ({
  subject: { type: 'user', id: ANA },
  action: { name: 'read' },
  resource: { type, ...(parent ? { parent } : {}) },
});
const giving = (subject: { type: 'user' | 'group'; id: string }, role = 'project-editor') => ({
  subject,
  resource: atlas,
  role,
  roles: projectRoles,
});
/** Writes tuples in the store, or takes them, without the provider: `<user> <relation> <object>`. */
const tell = async (what: 'writes' | 'deletes', ...tuples: string[]) => {
  const keys = tuples.map((tuple) => {
    const [user, relation, object] = tuple.split(' ');
    return { user, relation, object };
  });
  const response = await fetch(`${auth0.env.FGA_API_URL}/stores/${auth0.env.FGA_STORE_ID}/write`, {
    method: 'POST',
    headers: { authorization: 'Bearer token_FGA' },
    body: JSON.stringify({ [what]: { tuple_keys: keys } }),
  });
  expect(response.ok).toBe(true);
};
/** What a store was asked since the last time, by the last word of each address. */
const newlyAsked = () => sent.splice(0).map(({ url }) => url.slice(url.lastIndexOf('/') + 1));

/** The project atlas in the workspace sales, with Ana as its editor. */
const furnish = () => {
  auth0.register('workspace', 'sales');
  auth0.register('project', 'atlas', { parent: sales });
  auth0.grant('project', 'atlas', { user: ANA, role: 'project-editor' });
};

describe('questions', () => {
  it('asks in one request, with a token kept for the next ones, whether it may and whose the resource is', async () => {
    furnish();
    const provider = createProvider({ modelId: 'model_1' });
    expect(await provider.evaluate(asking('edit', atlas), createContext())).toBe(true);
    expect(await provider.evaluate(asking('edit', atlas), createContext(LUIS))).toBe(false);
    expect(sent.map(({ url }) => url)).toEqual([
      'https://auth.fga.dev/oauth/token',
      'https://api.us1.fga.dev/stores/store_TEST/batch-check',
      'https://api.us1.fga.dev/stores/store_TEST/batch-check',
    ]);
    expect(sent[0]?.body).toEqual({
      grant_type: 'client_credentials',
      client_id: 'client_FGA',
      client_secret: 'secret_FGA',
      audience: 'https://api.us1.fga.dev/',
    });
    expect(sent[1]).toMatchObject({
      authorization: 'Bearer token_FGA',
      body: {
        authorization_model_id: 'model_1',
        consistency: 'HIGHER_CONSISTENCY',
        checks: [
          {
            correlation_id: '0',
            tuple_key: { user: `user:${ANA}`, relation: 'edit', object: 'project:atlas' },
          },
          {
            correlation_id: '1',
            tuple_key: { user: 'organization:org_ACME', relation: 'organization', object: 'project:atlas' },
          },
        ],
      },
    });
  });

  it('denies what is of another organization, to somebody who has a role on it too', async () => {
    furnish();
    const provider = createProvider();
    const elsewhere = createContext(ANA, 'org_OTHER');
    expect(await provider.evaluate(asking('edit', atlas), elsewhere)).toBe(false);
    expect(
      await provider.searchActions({ ...asking('', atlas), actions: ['read', 'edit'] }, elsewhere),
    ).toEqual([]);
    expect(await provider.search(listing('project'), elsewhere)).toEqual([]);
    expect(await provider.search(listing('project', sales), elsewhere)).toEqual([]);
    const people = { action: { name: 'read' }, resource: atlas, roles: projectRoles };
    expect(await provider.searchPeople(people, elsewhere)).toEqual([]);
    auth0.grant('organization', 'org_ACME', { user: ANA, role: 'director' });
    expect(await provider.evaluate(asking('invite', acme), createContext())).toBe(true);
    expect(await provider.evaluate(asking('invite', acme), elsewhere)).toBe(false);
  });

  it('asks about the relation the settings give an action, and about a machine as a service', async () => {
    const provider = createProvider({ relation: (action, resource) => `can_${action}_${resource}` });
    await provider.evaluate(asking('edit', atlas), createContext('ROBOT'));
    expect(sent.at(-1)?.body.checks).toMatchObject([
      { tuple_key: { user: 'service:ROBOT', relation: 'can_edit_project' } },
      { tuple_key: { relation: 'organization' } },
    ]);
  });

  it('denies an id no store holds, and asks nobody', async () => {
    const provider = createProvider();
    for (const id of ['*', 'project:atlas', 'atlas#read', 'at las', 'atlas\n']) {
      expect(await provider.evaluate(asking('read', { type: 'project', id }), createContext())).toBe(false);
    }
    expect(await provider.search(listing('project'), createContext('*'))).toEqual([]);
    expect(sent).toEqual([]);
  });

  it('denies an id longer than a store holds, with its type, and asks about the longest', async () => {
    furnish();
    const provider = createProvider();
    const longest = 'x'.repeat(256 - 'project:'.length);
    const long = { type: 'project', id: `${longest}x` };
    const somebody = `auth0|${'x'.repeat(512 - 'user:auth0|'.length)}`;
    expect(await provider.evaluate(asking('read', long), createContext())).toBe(false);
    expect(await provider.evaluate(asking('read', atlas), createContext(`${somebody}x`))).toBe(false);
    expect(await provider.search(listing('project', long), createContext())).toEqual([]);
    await provider.unregister({ ...long, parents }, createContext());
    await expect(provider.register({ ...long, parent: sales, parents }, createContext())).rejects.toThrow(
      'nor one of over 256 characters',
    );
    expect(sent).toEqual([]);
    expect(await provider.evaluate(asking('read', { ...long, id: longest }), createContext(somebody))).toBe(
      false,
    );
    expect(newlyAsked()).toEqual(['token', 'batch-check']);
    expect(await provider.grant(giving({ type: 'user', id: `${somebody}x` }), createContext())).toBe(false);
    expect(await provider.grant(giving({ type: 'group', id: 'x'.repeat(251) }), createContext())).toBe(false);
    expect(sent).toEqual([]);
  });

  it('says what the caller may do, of all it is asked about', async () => {
    furnish();
    const actions = ['read', 'edit', 'share'];
    const asked = { ...asking('', atlas), actions };
    expect(await createProvider().searchActions(asked, createContext())).toEqual(['read', 'edit']);
    expect(auth0.asked.filter((question) => question.endsWith('batch-check'))).toHaveLength(1);
    // A store answers about fifty at a time.
    const many = [...Array.from({ length: 70 }, (_, index) => `action-${index}`), ...actions];
    expect(await createProvider().searchActions({ ...asked, actions: many }, createContext())).toEqual([
      'read',
      'edit',
    ]);
  });

  it('lists what the caller reaches in a parent, in the organization itself and everywhere', async () => {
    furnish();
    auth0.register('workspace', 'support');
    auth0.register('project', 'borealis', { parent: { type: 'workspace', id: 'support' } });
    auth0.grant('workspace', 'support', { user: ANA, role: 'workspace-admin' });
    const provider = createProvider();
    const context = createContext();
    expect(await provider.search(listing('project', sales), context)).toEqual(['atlas']);
    expect(await provider.search(listing('project'), context)).toEqual(['atlas', 'borealis']);
    expect(await provider.search(listing('workspace', acme), context)).toEqual(['support']);
    // A project in a workspace is not directly in the organization.
    expect(await provider.search(listing('project', acme), context)).toEqual([]);
  });

  it('says who may, and the role each has on the resource itself, by a group too', async () => {
    furnish();
    auth0.group('sales-team', [LUIS, ANA]);
    auth0.grant('project', 'atlas', { group: 'sales-team', role: 'project-viewer' });
    auth0.grant('workspace', 'sales', { user: EVA, role: 'workspace-admin' });
    const people = { action: { name: 'read' }, resource: atlas, roles: projectRoles };
    const group = { id: 'sales-team', name: 'sales-team' };
    const found = await createProvider().searchPeople(people, createContext());
    expect(found.toSorted((one, other) => one.id.localeCompare(other.id))).toEqual([
      { id: ANA, role: 'project-editor' },
      { id: EVA },
      { id: LUIS, role: 'project-viewer', group },
    ]);
  });

  it('lists the people of a group only when its role is why they may, and somebody has none of their own', async () => {
    furnish();
    auth0.group('everybody', [LUIS, EVA]);
    auth0.grant('project', 'atlas', { group: 'everybody', role: 'project-viewer' });
    const provider = createProvider();
    const people = async (action: string) => {
      const asked = { action: { name: action }, resource: atlas, roles: projectRoles };
      const found = await provider.searchPeople(asked, createContext());
      return [found, newlyAsked().filter((question) => question === 'list-users').length];
    };
    expect(await people('edit')).toEqual([[{ id: ANA, role: 'project-editor' }], 1]);
    auth0.group('editors', [ANA]);
    auth0.grant('project', 'atlas', { group: 'editors', role: 'project-editor' });
    expect(await people('edit')).toEqual([[{ id: ANA, role: 'project-editor' }], 1]);
    auth0.grant('project', 'atlas', { group: 'editors', role: 'project-viewer' });
    auth0.grant('workspace', 'sales', { user: LUIS, role: 'workspace-admin' });
    expect(await people('share')).toEqual([[{ id: LUIS }], 1]);
    const group = { id: 'everybody', name: 'everybody' };
    expect(await people('read')).toEqual([
      expect.arrayContaining([
        { id: ANA, role: 'project-editor' },
        { id: EVA, role: 'project-viewer', group },
        { id: LUIS, role: 'project-viewer', group },
      ]),
      3,
    ]);
  });

  it('names nobody who left the organization, and the caller whether the store was told of them or not', async () => {
    furnish();
    auth0.grant('project', 'atlas', { user: LUIS, role: 'project-viewer' });
    const asked = { action: { name: 'read' }, resource: atlas, roles: projectRoles };
    const listNames = async (userId: string) => {
      const people = await createProvider().searchPeople(asked, createContext(userId));
      return people.map(({ id }) => id);
    };
    expect(await listNames(ANA)).toEqual([ANA, LUIS]);
    await tell('deletes', `user:${LUIS} member organization:org_ACME`);
    expect(await listNames(ANA)).toEqual([ANA]);
    expect(await listNames(LUIS)).toEqual([ANA, LUIS]);
  });
});

describe('writes', () => {
  it('registers a resource, and moves one it holds', async () => {
    auth0.register('workspace', 'sales');
    auth0.register('workspace', 'support');
    auth0.createSession(ANA);
    auth0.grant('workspace', 'support', { user: ANA, role: 'workspace-admin' });
    const provider = createProvider();
    await provider.register({ parents, ...atlas, parent: sales }, createContext());
    expect(sent.at(-1)?.body).toEqual({
      writes: {
        tuple_keys: [{ user: 'workspace:sales', relation: 'workspace', object: 'project:atlas' }],
        on_duplicate: 'ignore',
      },
    });
    expect(await provider.evaluate(asking('read', atlas), createContext())).toBe(false);
    await provider.register(
      { parents, ...atlas, parent: { type: 'workspace', id: 'support' } },
      createContext(),
    );
    expect(await provider.evaluate(asking('read', atlas), createContext())).toBe(true);
    expect(await provider.search(listing('project', sales), createContext())).toEqual([]);
  });

  it('neither moves nor holds what is of another organization, or in something of one', async () => {
    furnish();
    const provider = createProvider();
    const elsewhere = createContext(EVA, 'org_OTHER');
    const own = { type: 'organization', id: 'org_OTHER' };
    const refusal = 'holds no such project of this organization';
    await expect(provider.register({ parents, ...atlas, parent: own }, elsewhere)).rejects.toThrow(refusal);
    const added = { type: 'project', id: 'new', parent: sales, parents };
    await expect(provider.register(added, elsewhere)).rejects.toThrow('holds no such workspace');
    const foreign = { ...added, parent: acme };
    await expect(provider.register(foreign, elsewhere)).rejects.toThrow('holds no such organization');
    await expect(provider.register({ ...added, id: 'a b' }, createContext())).rejects.toThrow(
      'holds no id with',
    );
    await expect(provider.grant(giving({ type: 'user', id: EVA }), elsewhere)).rejects.toThrow(refusal);
    await provider.revoke(giving({ type: 'user', id: ANA }), elsewhere);
    await provider.unregister({ ...sales, parents }, elsewhere);
    expect(await provider.evaluate(asking('edit', atlas), createContext())).toBe(true);
  });

  it('refuses to put a resource in what is in it, and moves it anywhere else', async () => {
    auth0.register('folder', 'plans');
    auth0.register('folder', 'drafts', { parent: { type: 'folder', id: 'plans' } });
    auth0.register('folder', 'old', { parent: { type: 'folder', id: 'drafts' } });
    auth0.register('folder', 'archive');
    auth0.grant('folder', 'plans', { user: ANA, role: 'folder-reader' });
    const provider = createProvider();
    const move = async (id: string, parent: { type: string; id: string }) => {
      await provider.register({ type: 'folder', id, parent, parents }, createContext());
    };
    for (const id of ['plans', 'drafts', 'old']) {
      await expect(move('plans', { type: 'folder', id })).rejects.toThrow(
        'cannot be in a folder that is in it',
      );
    }
    expect(await provider.evaluate(asking('read', { type: 'folder', id: 'old' }), createContext())).toBe(
      true,
    );
    auth0.register('workspace', 'sales');
    auth0.register('project', 'atlas', { parent: sales });
    auth0.register('folder', 'notes', { parent: atlas });
    const inNotes = { ...atlas, parent: { type: 'folder', id: 'notes' }, parents };
    await expect(provider.register(inNotes, createContext())).rejects.toThrow(
      'A project cannot be in a folder that is in it',
    );
    await move('drafts', { type: 'folder', id: 'archive' });
    expect(await provider.evaluate(asking('read', { type: 'folder', id: 'old' }), createContext())).toBe(
      false,
    );
    await move('plans', { type: 'folder', id: 'old' });
    expect(await provider.search(listing('folder', { type: 'folder', id: 'old' }), createContext())).toEqual([
      'plans',
    ]);
  });

  it('asks what a folder will be in when it moves, and no more for what can be in nothing of its own', async () => {
    furnish();
    auth0.register('workspace', 'support');
    auth0.register('folder', 'plans');
    auth0.register('folder', 'archive');
    const provider = createProvider();
    const folder = { type: 'folder', id: 'plans', parent: { type: 'folder', id: 'archive' }, parents };
    await provider.register(folder, createContext());
    const askedToMove = newlyAsked().filter((question) => question !== 'token');
    expect(askedToMove.toSorted()).toEqual(['batch-check', 'read', 'read', 'write']);
    await provider.register(
      { ...atlas, parent: { type: 'workspace', id: 'support' }, parents },
      createContext(),
    );
    const asked = newlyAsked().filter((question) => question !== 'token');
    expect(asked.toSorted()).toEqual(['batch-check', 'read', 'write']);
  });

  it('keeps a role that is named like a type when its resource moves', async () => {
    furnish();
    auth0.register('workspace', 'support');
    auth0.grant('project', 'atlas', { user: LUIS, role: 'user' });
    const provider = createProvider();
    await provider.register(
      { ...atlas, parent: { type: 'workspace', id: 'support' }, parents },
      createContext(),
    );
    expect(await provider.evaluate(asking('read', atlas), createContext(LUIS))).toBe(true);
    auth0.register('project', 'atlas', { parent: sales });
    expect(await provider.evaluate(asking('read', atlas), createContext(LUIS))).toBe(true);
  });

  it('places again, or forgets, what two writes that crossed left without an organization', async () => {
    const provider = createProvider();
    const [plans, drafts] = [
      { type: 'folder', id: 'plans' },
      { type: 'folder', id: 'drafts' },
    ];
    // Each was put in the other.
    const crossed = ['folder:drafts folder folder:plans', 'folder:plans folder folder:drafts'];
    const reader = `user:${ANA} folder-reader folder:drafts`;
    await tell('writes', ...crossed, reader);
    await provider.register({ ...plans, parent: acme, parents }, createContext());
    expect(await provider.evaluate(asking('read', drafts), createContext())).toBe(true);
    await tell('deletes', 'organization:org_ACME organization folder:plans');
    await tell('writes', ...crossed);
    await provider.unregister({ ...plans, parents }, createContext());
    await provider.register({ ...drafts, parent: acme, parents }, createContext());
    expect(await provider.evaluate(asking('read', drafts), createContext())).toBe(false);
    // Something was put in a folder while that was forgotten: forgetting it again finds what is left.
    await tell('writes', 'folder:gone folder folder:late', `user:${ANA} folder-reader folder:late`);
    await provider.unregister({ type: 'folder', id: 'gone', parents }, createContext());
    await provider.register({ type: 'folder', id: 'late', parent: acme, parents }, createContext());
    const late = asking('read', { type: 'folder', id: 'late' });
    expect(await provider.evaluate(late, createContext())).toBe(false);
  });

  it('leaves what another organization has where it is, whatever it is in there', async () => {
    // policy.ts no longer says that a project may be directly in the organization, as this one is.
    auth0.register('project', 'borealis');
    auth0.grant('project', 'borealis', { user: ANA, role: 'project-viewer' });
    const borealis = { type: 'project', id: 'borealis', parents };
    const elsewhere = createContext(EVA, 'org_OTHER');
    const provider = createProvider();
    await tell('writes', 'organization:org_OTHER organization workspace:theirs');
    await provider.unregister(borealis, elsewhere);
    const theirs = { type: 'workspace', id: 'theirs' };
    await expect(provider.register({ ...borealis, parent: theirs }, elsewhere)).rejects.toThrow(
      'holds no such project',
    );
    expect(await provider.evaluate(asking('read', borealis), createContext())).toBe(true);
    // Its own organization moves it to where policy.ts says.
    auth0.register('workspace', 'sales');
    await provider.register({ ...borealis, parent: sales }, createContext());
    expect(await provider.search(listing('project', acme), createContext())).toEqual([]);
    expect(await provider.search(listing('project', sales), createContext())).toEqual(['borealis']);
  });

  it('leaves somebody with the role said and no other declared, however often it is said', async () => {
    furnish();
    auth0.createSession(LUIS);
    const provider = createProvider();
    const listActions = async (userId: string) =>
      await provider.searchActions(
        { ...asking('', atlas), actions: ['read', 'edit'] },
        createContext(userId),
      );
    const luis = { type: 'user', id: LUIS } as const;
    expect(await provider.grant(giving(luis), createContext())).toBe(true);
    expect(await provider.grant(giving(luis), createContext())).toBe(true);
    expect(await listActions(LUIS)).toEqual(['read', 'edit']);
    expect(await provider.grant(giving(luis, 'project-viewer'), createContext())).toBe(true);
    expect(await listActions(LUIS)).toEqual(['read']);
    await provider.revoke(giving(luis), createContext());
    await provider.revoke(giving(luis), createContext());
    expect(await listActions(LUIS)).toEqual([]);
    expect(await listActions(ANA)).toEqual(['read', 'edit']);
  });

  it('gives a role to nobody outside the organization, person or group', async () => {
    furnish();
    auth0.createSession(EVA, { organizationId: 'org_OTHER' });
    const provider = createProvider();
    for (const subject of [
      { type: 'user', id: EVA },
      { type: 'user', id: '*' },
      { type: 'group', id: 'nobody-made' },
    ] as const) {
      expect(await provider.grant(giving(subject), createContext())).toBe(false);
    }
    expect(auth0.asked.filter((question) => question.endsWith('/write'))).toEqual([]);
  });

  it('forgets whoever had a role, however many they are', async () => {
    furnish();
    for (let index = 0; index < 130; index += 1) {
      auth0.grant('project', 'atlas', { user: `auth0|${index}`, role: 'project-viewer' });
    }
    const provider = createProvider();
    await provider.unregister({ ...atlas, parents }, createContext());
    // It is forgotten already.
    await provider.unregister({ ...atlas, parents }, createContext());
    await provider.register({ parents, ...atlas, parent: sales }, createContext());
    const people = { action: { name: 'read' }, resource: atlas, roles: projectRoles };
    expect(await provider.searchPeople(people, createContext())).toEqual([]);
  });

  it('forgets a resource and all that is in it, and finishes what was cut short', async () => {
    furnish();
    for (let index = 0; index < 230; index += 1) {
      auth0.register('project', `project-${index}`, { parent: sales });
      auth0.grant('project', `project-${index}`, { user: ANA, role: 'project-viewer' });
    }
    const provider = createProvider();
    let writes = 0;
    instead = (url) => {
      writes += url.endsWith('/write') ? 1 : 0;
      return url.endsWith('/write') && writes > 50 ? new Response(null, { status: 429 }) : undefined;
    };
    await expect(provider.unregister({ ...sales, parents }, createContext())).rejects.toThrow(
      'api.us1.fga.dev answered 429.',
    );
    // It asks for what is in each, by what policy.ts says, and never for the model.
    expect(new Set(newlyAsked())).toEqual(new Set(['token', 'batch-check', 'read', 'write']));
    instead = () => undefined;
    await provider.unregister({ ...sales, parents }, createContext());
    await provider.register({ ...sales, parent: acme, parents }, createContext());
    expect(await provider.search(listing('project', sales), createContext())).toEqual([]);
    await provider.register({ parents, ...atlas, parent: sales }, createContext());
    expect(await provider.evaluate(asking('read', atlas), createContext())).toBe(false);
  });
});

describe('answers that decide nothing', () => {
  it('throws for whatever is no decision', async () => {
    const decided = (answer: unknown) => () =>
      Response.json({ result: { '0': answer, '1': { allowed: true } } });
    const answers = [
      decided(undefined),
      decided({ allowed: 'true' }),
      decided({ allowed: true, error: { input_error: 'validation_error', message: 'no such relation' } }),
      () => Response.json({ result: { '0': { allowed: true } } }),
      () => Response.json({ allowed: true }),
      () => new Response(null, { status: 403 }),
      () => new Response(null, { status: 302, headers: { location: 'https://elsewhere.example.test' } }),
    ];
    for (const answer of answers) {
      instead = (url) => (url.endsWith('/batch-check') ? answer() : undefined);
      await expect(createProvider().evaluate(asking('edit', atlas), createContext())).rejects.toThrow();
    }
    // Beside a decision, an error without a message says nothing.
    const empty = { allowed: true, error: { message: '' } };
    instead = (url) => (url.endsWith('/batch-check') ? decided(empty)() : undefined);
    expect(await createProvider().evaluate(asking('edit', atlas), createContext())).toBe(true);
  });

  it('answers no part of a list', async () => {
    const ids = (count: number, type: string) =>
      Array.from({ length: count }, (_, index) => `${type}:${index}`);
    const answered = async (objects: unknown) => {
      instead = (url) => (url.endsWith('/list-objects') ? Response.json({ objects }) : undefined);
      return await createProvider().search(listing('project'), createContext());
    };
    expect(await answered(ids(1001, 'project'))).toHaveLength(1001);
    await expect(answered(ids(1000, 'project'))).rejects.toThrow('lists 1000 of the type project at most');
    await expect(answered(ids(10_000, 'project'))).rejects.toThrow('may hold more');
    await expect(answered(ids(1, 'user'))).rejects.toThrow('something other than a list of project');
    await expect(answered(undefined)).rejects.toThrow('something other than a list of project');

    furnish();
    const named = async (users: unknown[]) => {
      instead = (url) => (url.endsWith('/list-users') ? Response.json({ users }) : undefined);
      return await createProvider().searchPeople(
        { action: { name: 'read' }, resource: atlas, roles: [] },
        createContext(),
      );
    };
    const crowd = Array.from({ length: 250 }, (_, index) => ({
      object: { type: 'user', id: `auth0|${index}` },
    }));
    for (const { object: person } of crowd) {
      auth0.createSession(person.id);
    }
    await expect(named(crowd)).rejects.toThrow('lists 250 people at most');
    expect(await named(crowd.slice(1))).toHaveLength(249);
    await expect(named([{ wildcard: { type: 'user' } }])).rejects.toThrow('no list names everyone');
  });

  it('says what the authorization model lacks, or which credential to look at, and no secret', async () => {
    const readMessage = async (status: number) => {
      instead = (url) => (url.endsWith('/batch-check') ? new Response('{}', { status }) : undefined);
      const refusal = await Promise.resolve(
        createProvider().evaluate(asking('edit', atlas), createContext()),
      ).catch((error: unknown) => error);
      return String(refusal);
    };
    expect(await readMessage(400)).toContain('The authorization model declares');
    expect(await readMessage(401)).toContain('Check the credential this Worker sends it.');
    expect(`${await readMessage(400)}${await readMessage(401)}`).not.toMatch(/secret_FGA|token_FGA|ANA/v);
  });
});

describe('the credential', () => {
  const tokensAsked = () => auth0.asked.filter((question) => question === 'POST /oauth/token').length;

  it('is asked for again before it expires, and after it was refused', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'Temporal'] });
    const provider = createProvider();
    const ask = async () => await provider.evaluate(asking('edit', atlas), createContext());
    await ask();
    vi.advanceTimersByTime(86_300_000);
    await ask();
    expect(tokensAsked()).toBe(1);
    vi.advanceTimersByTime(60_000);
    await ask();
    expect(tokensAsked()).toBe(2);
    instead = (url) => (url.endsWith('/batch-check') ? new Response(null, { status: 401 }) : undefined);
    await expect(ask()).rejects.toThrow('401');
    instead = () => undefined;
    await ask();
    expect(tokensAsked()).toBe(3);
  });

  it.each([
    [400, 1],
    [429, 1],
    [500, 1],
    [401, 2],
    [403, 2],
  ])('is let go of when a store answers %i to it, or kept: %i asked for', async (status, count) => {
    const provider = createProvider();
    const ask = async () => await provider.evaluate(asking('edit', atlas), createContext());
    await ask();
    instead = (url) => (url.endsWith('/batch-check') ? new Response(null, { status }) : undefined);
    await expect(ask()).rejects.toThrow(String(status));
    instead = () => undefined;
    await ask();
    expect(tokensAsked()).toBe(count);
  });

  it('is a key for an OpenFGA server of your own, or none for one on this machine', async () => {
    instead = () => Response.json({ result: { '0': { allowed: true }, '1': { allowed: true } } });
    const url = 'https://fga.example.test';
    const own = auth0Policy<Env>(() => ({ url, storeId: 'store_1', apiToken: { get: async () => 'key' } }));
    expect(await own.evaluate(asking('edit', atlas), createContext())).toBe(true);
    const local = auth0Policy<Env>(() => ({ url: 'http://localhost:8080', storeId: 'store_1' }));
    expect(await local.evaluate(asking('edit', atlas), createContext())).toBe(true);
    expect(sent.map((request) => [request.url, request.authorization])).toEqual([
      [`${url}/stores/store_1/batch-check`, 'Bearer key'],
      ['http://localhost:8080/stores/store_1/batch-check', null],
    ]);
  });

  // The compiler refuses the ones it can see, which a cast lets through.
  it.each<[object, string]>([
    [{ url: 'http://api.us1.fga.dev' }, 'reached at an HTTPS URL'],
    [{ url: 'https://user:key@api.us1.fga.dev' }, 'HTTPS URL without credentials'],
    [{ storeId: '' }, 'auth0Policy takes a storeId'],
    [{ clientSecret: undefined }, 'and clientId and clientSecret for Auth0 FGA'],
    [{ clientId: undefined }, 'and clientId and clientSecret for Auth0 FGA'],
    [{ clientId: '' }, 'and clientId and clientSecret for Auth0 FGA'],
    [{ apiToken: 'key' }, 'or apiToken for an OpenFGA server of your own'],
    [{ store: 'x' }, 'auth0Policy does not take store'],
  ])('refuses the settings %j before anybody is asked', async (changes, why) => {
    const asked = createProvider(changes).evaluate(asking('edit', atlas), createContext());
    await expect(asked).rejects.toMatchObject({
      name: 'ProjectError',
      message: expect.stringContaining(why),
    });
    expect(sent).toEqual([]);
  });
});
