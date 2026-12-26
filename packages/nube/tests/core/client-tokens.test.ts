/** Whose token a call carries: none when nobody is signed in, and another one after the API refuses it. */
import { describe, expect, it, vi } from 'vite-plus/test';

import { defineErrors, defineHandler, defineScopes, nube, t } from '../../src';
import { bindRoute } from '../../src/bind';
import { clientOf } from '../../src/client';
import type { ClientOptions, ClientRoute } from '../../src/client';
import { problemType } from '../../src/core/http/problems';
import { createTestHandler } from '../../src/testing';

const Scope = defineScopes('notes', { notes: ['share'] });
const errors = defineErrors({
  LOGIN_REFUSED: { status: 401, message: 'The other service refused this login.' },
});
const base = nube({
  name: 'notes',
  namespace: 'notes',
  title: 'Notes',
  version: '1',
  origin: 'https://notes.example.test',
  tokens: {},
  errors,
});
const written: string[] = [];
/** The routes of this service, by the method that calls each one. */
const routes = {
  read: defineHandler({
    description: 'Read the notes.',
    permissions: false,
    output: { titles: t.Array(t.String(), { maxItems: 10 }) },
    handler: () => ({ titles: [...written] }),
  }),
  create: defineHandler({
    description: 'Create a note.',
    permissions: false,
    input: { title: t.String() },
    output: { title: t.String() },
    handler: ({ input }) => {
      written.push(input.title);
      return input;
    },
  }),
  share: defineHandler({
    description: 'Share the notes.',
    permissions: [Scope.NOTES_SHARE],
    output: { shared: t.Boolean() },
    handler: () => ({ shared: true }),
  }),
  bring: defineHandler({
    description: 'Bring the notes of another service.',
    permissions: false,
    errors: ['LOGIN_REFUSED'] as never,
    output: { imported: t.Boolean() },
    handler(call) {
      throw (call.errors as unknown as Record<'LOGIN_REFUSED', () => Error>).LOGIN_REFUSED();
    },
  }),
  put: defineHandler({
    description: 'Keep a file.',
    permissions: false,
    http: { body: 'bytes' },
    output: { text: t.String() },
    handler: async ({ body }) => ({ text: new TextDecoder().decode(await body.read()) }),
  }),
};
const app = base
  .mount(
    bindRoute(base, routes.read, { method: 'GET', path: '/v1/notes', name: 'readNotes' }),
    bindRoute(base, routes.create, { method: 'POST', path: '/v1/notes', name: 'createNote' }),
    bindRoute(base, routes.share, { method: 'POST', path: '/v1/notes/share', name: 'shareNotes' }),
    bindRoute(base, routes.bring, { method: 'POST', path: '/v1/notes/import', name: 'importNotes' }),
    bindRoute(base, routes.put, { method: 'PUT', path: '/v1/file', name: 'putFile' })
  )
  .build();

const described = {
  input: { type: 'object', properties: {} },
  invalidates: [],
  errors: [],
  effect: 'write',
} as const;
const problems = Object.fromEntries(
  Object.values(app.errors.definitions).map(({ code, status, message, retryable = false }) => [
    code,
    { type: problemType(app, code), status, title: message, retryable },
  ])
);
const contract = {
  base: '/api',
  problems,
  groups: {
    notes: {
      read: { ...described, name: 'readNotes', method: 'GET', path: '/v1/notes', effect: 'read' },
      create: { ...described, name: 'createNote', method: 'POST', path: '/v1/notes' },
      share: { ...described, name: 'shareNotes', method: 'POST', path: '/v1/notes/share' },
      bring: { ...described, name: 'importNotes', method: 'POST', path: '/v1/notes/import' },
      put: { ...described, name: 'putFile', method: 'PUT', path: '/v1/file', body: 'bytes' },
    },
  },
} as const;
type Notes = (typeof contract)['groups']['notes'];
/** The client of those routes, as the generated module types it. */
interface Api {
  notes: { [Method in keyof Notes]: ClientRoute<(typeof routes)[Method], Notes[Method]>['method'] };
}

/**
 * A page of this service, whose API admits the token `new` alone. Its session answers the token it holds, `old` at
 * first, and what `renew` answers when it is asked for another.
 */
const openPage = ({
  held = 'old',
  renew = async () => 'new',
  ...options
}: Partial<ClientOptions> & { held?: string | null; renew?: () => Promise<string | null> } = {}) => {
  let token = held;
  const renewals = vi.fn(renew);
  /** The token of every request that reached the API, in order. */
  const sent: (string | null)[] = [];
  const dispatch = createTestHandler(app, {
    basePath: '/api',
    verify: async (bearer) =>
      bearer === 'new' ? { sub: 'user_1', client_id: 'web', org_id: 'org_1', scope: '' } : null,
  });
  const api = clientOf<Api>(contract, {
    origin: 'https://notes.example.test',
    async getAccessToken({ forceRefresh }) {
      if (forceRefresh) {
        token = await renewals();
      }
      return token;
    },
    async fetch(input, init) {
      const request = new Request(input, init);
      sent.push(request.headers.get('authorization'));
      return await dispatch(request, {});
    },
    ...options,
  });
  return { api, sent, renewals };
};

it.each([null, ''])('sends nothing and answers UNAUTHORIZED when nobody is signed in: %j', async (held) => {
  const { api, sent, renewals } = openPage({ held });
  const refused = { name: 'ClientError', code: 'UNAUTHORIZED', status: 401, requestId: '' };
  await expect(api.notes.read({})).rejects.toMatchObject(refused);
  expect([sent, renewals.mock.calls]).toEqual([[], []]);
});

describe('a token the API refuses', () => {
  it('is renewed once for every call it was refused for, and each call is sent once more', async () => {
    written.length = 0;
    const { api, sent, renewals } = openPage();
    await Promise.all([api.notes.create({ title: 'Milk' }), api.notes.read({}), api.notes.read({})]);
    expect(renewals).toHaveBeenCalledOnce();
    expect(sent).toEqual([
      'Bearer old',
      'Bearer old',
      'Bearer old',
      'Bearer new',
      'Bearer new',
      'Bearer new',
    ]);
    // A refused request never reached the operation, so repeating a write wrote it once.
    expect(written).toEqual(['Milk']);
  });

  it('is not renewed again for a call that hears of it late: the page holds another by then', async () => {
    const late = Promise.withResolvers<undefined>();
    const { api, renewals } = openPage({
      afterResponse: (_response, request) =>
        request.method === 'POST' && request.headers.get('authorization') === 'Bearer old'
          ? late.promise
          : undefined,
    });
    const creating = api.notes.create({ title: 'Bread' });
    await api.notes.read({});
    late.resolve(undefined);
    expect(await creating).toEqual({ title: 'Bread' });
    expect(renewals).toHaveBeenCalledOnce();
  });

  it.each([null, 'old'])('is refused as it was when there is no other: %j', async (answer) => {
    const { api, sent } = openPage({ renew: async () => answer });
    const refusal = await api.notes.read({}).catch((error: unknown) => error);
    expect(refusal).toMatchObject({ code: 'UNAUTHORIZED', requestId: expect.stringMatching(/./) });
    expect(sent).toEqual(['Bearer old']);
  });

  it('is renewed once for a call, however the second one ends', async () => {
    const { api, sent, renewals } = openPage({ renew: async () => 'newer' });
    await expect(api.notes.read({})).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
    expect(sent).toEqual(['Bearer old', 'Bearer newer']);
    expect(renewals).toHaveBeenCalledOnce();
  });

  it('fails the call as its renewal failed, and is renewed again for the next one', async () => {
    const renew = vi
      .fn(async () => 'new')
      .mockRejectedValueOnce(new Error('The identity provider is out of reach.'));
    const { api } = openPage({ renew });
    await expect(api.notes.read({})).rejects.toThrow('The identity provider is out of reach.');
    expect(await api.notes.create({ title: 'Eggs' })).toEqual({ title: 'Eggs' });
    expect(renew).toHaveBeenCalledTimes(2);
  });

  it('is renewed for that refusal alone, not for a scope, an error of the project or another 401', async () => {
    const { api, renewals, sent } = openPage({ held: 'new' });
    await expect(api.notes.share({})).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(api.notes.bring({})).rejects.toMatchObject({ code: 'LOGIN_REFUSED', status: 401 });
    expect(sent).toHaveLength(2);
    const behindAProxy = openPage({ fetch: async () => new Response('Sign in', { status: 401 }) });
    await expect(behindAProxy.api.notes.read({})).rejects.toMatchObject({
      code: 'INTERNAL_ERROR',
      status: 401,
    });
    expect([...renewals.mock.calls, ...behindAProxy.renewals.mock.calls]).toEqual([]);
  });

  it('holds each call to its own deadline while the renewal they share goes on', async () => {
    const renewal = Promise.withResolvers<string>();
    const { api, renewals } = openPage({ renew: () => renewal.promise });
    const leaving = new AbortController();
    const patient = api.notes.read({});
    const hurried = api.notes.read({}, { timeoutMs: 20 });
    const left = api.notes.read({}, { signal: leaving.signal });
    await expect(hurried).rejects.toMatchObject({ name: 'TimeoutError' });
    leaving.abort();
    await expect(left).rejects.toMatchObject({ name: 'AbortError' });
    renewal.resolve('new');
    expect(await patient).toHaveProperty('titles');
    expect(renewals).toHaveBeenCalledOnce();
  });

  it('sends the same bytes again, runs the hooks for each request and reports one upload', async () => {
    const hooks: string[] = [];
    const { api } = openPage({
      beforeRequest: ({ method }) => {
        hooks.push(`before ${method}`);
      },
      afterResponse: ({ status }) => {
        hooks.push(`after ${status}`);
      },
    });
    const progress: number[] = [];
    const answer = await api.notes.put(
      {},
      { body: new Blob(['Milk']), onUploadProgress: (share) => progress.push(share) }
    );
    expect(answer).toEqual({ text: 'Milk' });
    expect(hooks).toEqual(['before PUT', 'after 401', 'before PUT', 'after 200']);
    expect(progress).toEqual([0, 1]);
    // A mutation would send no bytes: they are an option of each call.
    expect(api.notes.put).not.toHaveProperty('mutationOptions');
  });
});
