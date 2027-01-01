import { expect, it } from 'bun:test';

/**
 * What the app may send a route and what it reads: a path field is the text of the browser's address, every
 * other field its schema's type.
 */
import { skipToken } from '@tanstack/react-query';

import { Attachment, defineHandler, nube, standardErrors, t } from '../../src';
import { bindRoute } from '../../src/bind';
import { createApiClient } from '../../src/client';
import type { ClientRoute } from '../../src/client';
import { defineId } from '../../src/schemas';
import { createTestHandler } from '../../src/testing';
import { known } from '../ids';

const NoteId = defineId('note');
const base = nube({
  name: 'notes',
  namespace: 'notes',
  title: 'Notes',
  version: '1',
  origin: 'https://notes.example.test',
  tokens: {},
  errors: standardErrors,
});
const move = defineHandler({
  description: 'Move a note after another.',
  permissions: false,
  input: { noteId: NoteId.schema, after: NoteId.schema },
  output: { moved: t.Boolean() },
  handler: () => ({ moved: true }),
});
const getNote = defineHandler({
  description: 'Read a note.',
  permissions: false,
  input: { noteId: NoteId.schema },
  output: { title: t.String() },
  handler: () => ({ title: 'Groceries' }),
});
const contract = {
  base: '/api',
  problems: {},
  groups: {
    notes: {
      move: {
        name: 'moveNote',
        method: 'POST',
        path: '/v1/notes/{noteId}/move',
        input: { type: 'object', properties: { noteId: {}, after: {} } },
        invalidates: [],
        errors: [],
        effect: 'write',
      },
      get: {
        name: 'getNote',
        method: 'GET',
        path: '/v1/notes/{noteId}',
        input: { type: 'object', properties: { noteId: {} } },
        invalidates: [],
        errors: [],
        effect: 'read',
      },
    },
  },
} as const;
type Notes = (typeof contract)['groups']['notes'];
/** The client of those two routes, as the generated module types it. */
interface Api {
  notes: {
    move: ClientRoute<typeof move, Notes['move']>['method'];
    get: ClientRoute<typeof getNote, Notes['get']>['method'];
  };
}

it('takes a route parameter as the address gives it, and other ids as their schema types them', async () => {
  const sent: [string, unknown][] = [];
  const api = createApiClient<Api>(contract, {
    origin: 'https://notes.example.test',
    getAccessToken: () => Promise.resolve('token'),
    fetch: async (input, init) => {
      const request = new Request(input, init);
      sent.push([new URL(request.url).pathname, await request.json()]);
      return Response.json({ moved: true });
    },
  });
  const params: { noteId: string } = { noteId: known.note(1) };
  await api.notes.move({ ...params, after: known.note(2) });
  expect(sent).toEqual([[`/api/v1/notes/${known.note(1)}/move`, { after: known.note(2) }]]);
  // @ts-expect-error -- another resource's id is no note's: only the path field is any text.
  await api.notes.move({ ...params, after: 'user_2' });
  // @ts-expect-error -- the path field is still required.
  await expect(api.notes.move({ after: known.note(2) })).rejects.toThrow('noteId: a path value is');
});

it('gives a query that waits, from skipToken, the key its reads share', () => {
  const api = createApiClient<Api>(contract, {
    origin: 'https://notes.example.test',
    getAccessToken: () => Promise.resolve('token'),
  });
  const note = api.notes.get.queryOptions({ noteId: known.note(1) });
  const waiting = api.notes.get.queryOptions(skipToken);
  expect(waiting.queryFn).toBe(skipToken);
  expect(waiting.queryKey).toEqual<unknown>(['notes', 'getNote']);
  expect(note.queryKey).toEqual<unknown>([...waiting.queryKey, { noteId: known.note(1) }]);
});

it('types an input by the name of its operation as its method takes it', () => {
  type Sent = ClientRoute<typeof move, Notes['move']>['input'];
  const params: { noteId: string } = { noteId: known.note(1) };
  const sent: Sent = { ...params, after: known.note(2) };
  // @ts-expect-error -- only the path field is any text.
  const refused: Sent = { ...params, after: 'user_2' };
  expect([sent.after, refused.after]).toEqual<unknown>([known.note(2), 'user_2']);
});

it('sends each field as text the service reads back as the same value, and names one that has none', async () => {
  const search = defineHandler({
    description: 'Search the notes.',
    permissions: false,
    input: {
      q: t.Optional(t.String()),
      pinned: t.Optional(t.Boolean()),
      years: t.Optional(t.Array(t.Integer())),
      tags: t.Optional(t.Array(t.String())),
    },
    output: { read: t.Unknown() },
    handler: ({ input }) => ({ read: input }),
  });
  const upload = defineHandler({
    description: 'Keep a file.',
    permissions: false,
    input: { name: t.String(), pages: t.Integer(), years: t.Array(t.Integer()) },
    http: { body: 'bytes', headers: { name: 'x-name', years: 'x-years' } },
    output: { read: t.Unknown() },
    handler: ({ input }) => ({ read: input }),
  });
  const service = base
    .mount(
      bindRoute(base, search, { method: 'GET', path: '/v1/notes', name: 'searchNotes' }),
      bindRoute(base, upload, { method: 'PUT', path: '/v1/file', name: 'putFile' }),
    )
    .build();
  const dispatch = createTestHandler(service, {
    basePath: '/api',
    verify: async () => ({ sub: 'user_1', client_id: 'web', org_id: 'org_1', scope: '' }),
  });
  const described = { input: { type: 'object', properties: {} }, invalidates: [], errors: [] } as const;
  const notes = {
    search: { ...described, name: 'searchNotes', method: 'GET', path: '/v1/notes', effect: 'read' },
    upload: {
      ...described,
      name: 'putFile',
      method: 'PUT',
      path: '/v1/file',
      effect: 'write',
      body: 'bytes',
      headers: { name: 'x-name', years: 'x-years' },
    },
  } as const;
  const api = createApiClient<{
    notes: {
      search: ClientRoute<typeof search, (typeof notes)['search']>['method'];
      upload: ClientRoute<typeof upload, (typeof notes)['upload']>['method'];
    };
  }>(
    { base: '/api', problems: {}, groups: { notes } },
    {
      origin: 'https://notes.example.test',
      getAccessToken: () => Promise.resolve('token'),
      fetch: (input, init) => dispatch(new Request(input, init), {}),
    },
  );
  const asked = { q: 'a, b', pinned: false, years: [2025, 2026], tags: ['x', 'y'] };
  expect(await api.notes.search(asked)).toEqual({ read: asked });
  const file = { name: 'a, b.pdf', pages: 2, years: [2025, 2026] };
  expect(await api.notes.upload(file, { body: new Uint8Array([1]) })).toEqual({ read: file });
  await expect(api.notes.search({ tags: [] })).rejects.toThrow(/^tags: a query or header value is text/v);
  await expect(api.notes.search({ tags: ['a,b'] })).rejects.toThrow(/no comma/v);
});

it('answers the file of a route whose output is Attachment as its Response', async () => {
  const exported = defineHandler({
    description: 'Export a note as text.',
    permissions: false,
    input: { noteId: NoteId.schema },
    output: Attachment,
    handler: () => {
      const body = new TextEncoder().encode('Milk');
      return { body, byteLength: body.byteLength, contentType: 'text/plain', filename: 'note.txt' };
    },
  });
  const route = { method: 'GET', path: '/v1/notes/{noteId}/export', name: 'exportNote' } as const;
  const service = base.mount(bindRoute(base, exported, route)).build();
  expect(service.operations.exportNote.http.response).toBe('attachment');
  const dispatch = createTestHandler(service, {
    basePath: '/api',
    verify: async () => ({ sub: 'user_1', client_id: 'web', org_id: 'org_1', scope: '' }),
  });
  const input = { type: 'object', properties: {} } as const;
  const described = {
    ...route,
    response: 'attachment',
    input,
    invalidates: [],
    errors: [],
    effect: 'read',
  } as const;
  const exports = { base: '/api', problems: {}, groups: { notes: { export: described } } };
  type Exported = { notes: { export: ClientRoute<typeof exported, typeof described>['method'] } };
  const api = createApiClient<Exported>(exports, {
    origin: 'https://notes.example.test',
    getAccessToken: () => Promise.resolve('token'),
    fetch: (address, init) => dispatch(new Request(address, init), {}),
  });
  const file: Response = await api.notes.export({ noteId: NoteId.create() });
  expect(file.headers.get('content-type')).toBe('text/plain');
  expect(await file.text()).toBe('Milk');
});
