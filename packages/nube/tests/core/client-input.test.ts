/** What the app may send a route: a path field is the text of the browser's address, every other field its schema's type. */
import { skipToken } from '@tanstack/react-query';
import { expect, it } from 'vite-plus/test';

import { defineHandler, nube, standardErrors, t } from '../../src';
import { bindRoute } from '../../src/bind';
import { clientFor } from '../../src/client';
import type { ClientInput } from '../../src/client';
import { defineId } from '../../src/schemas';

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
const app = base
  .mount(
    bindRoute(base, move, { method: 'POST', path: '/v1/notes/{noteId}/move', name: 'moveNote' }),
    bindRoute(base, getNote, { method: 'GET', path: '/v1/notes/{noteId}', name: 'getNote' })
  )
  .build();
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

it('takes a route parameter as the address gives it, and other ids as their schema types them', async () => {
  const sent: [string, unknown][] = [];
  const api = clientFor<typeof app>()(contract, {
    origin: 'https://notes.example.test',
    getAccessToken: () => Promise.resolve('token'),
    fetch: async (input, init) => {
      const request = new Request(input, init);
      sent.push([new URL(request.url).pathname, await request.json()]);
      return Response.json({ moved: true });
    },
  });
  const params: { noteId: string } = { noteId: 'note_1' };
  await api.notes.move({ ...params, after: 'note_2' });
  expect(sent).toEqual([['/api/v1/notes/note_1/move', { after: 'note_2' }]]);
  // @ts-expect-error -- another resource's id is no note's: only the path field is any text.
  await api.notes.move({ ...params, after: 'user_2' });
  // @ts-expect-error -- the path field is still required.
  await expect(api.notes.move({ after: 'note_2' })).rejects.toThrow('Path values must be');
});

it('gives a query that waits, from skipToken, the key its reads share', () => {
  const api = clientFor<typeof app>()(contract, {
    origin: 'https://notes.example.test',
    getAccessToken: () => Promise.resolve('token'),
  });
  const note = api.notes.get.queryOptions({ noteId: 'note_1' });
  const waiting = api.notes.get.queryOptions(skipToken);
  expect(waiting.queryFn).toBe(skipToken);
  expect(waiting.queryKey).toEqual(['notes', 'getNote']);
  expect(note.queryKey).toEqual([...waiting.queryKey, { noteId: 'note_1' }]);
});

it('types an input by the name of its operation as its method takes it', () => {
  type Sent = ClientInput<typeof app, typeof contract, 'moveNote'>;
  const params: { noteId: string } = { noteId: 'note_1' };
  const sent: Sent = { ...params, after: 'note_2' };
  // @ts-expect-error -- only the path field is any text.
  const refused: Sent = { ...params, after: 'user_2' };
  expect([sent.after, refused.after]).toEqual(['note_2', 'user_2']);
});
