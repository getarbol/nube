/**
 * An operation's input from its HTTP request: each field read from its one place, and a request that puts one
 * elsewhere, or sends a body the operation cannot read, told which field and what was expected.
 */
import { describe, expect, it } from 'bun:test';

import { nube, ok, t } from '../../src';
import { registerOperation } from '../../src/core/application/builder';
import { defineErrors } from '../../src/core/errors/errors';
import { createTestHandler } from '../../src/testing';
import { known, NoteId } from '../ids';

const ORIGIN = 'https://notes.example.test';
const strict = { additionalProperties: false } as const;
const writes = {
  scope: 'notes:notes:write',
  effect: 'write',
  output: t.Object({ read: t.Unknown() }, strict),
} as const;

const base = nube<Record<string, string>>({
  name: 'notes',
  namespace: 'notes',
  title: 'Notes',
  version: '1',
  origin: ORIGIN,
  tokens: { audience: `${ORIGIN}/mcp` },
  errors: defineErrors({}),
});
const withUpdateNote = registerOperation(
  base,
  'updateNote',
  {
    ...writes,
    title: 'Update a note',
    description: 'Change a note.',
    input: t.Object({ noteId: NoteId.schema, text: t.Optional(t.String()) }, strict),
    http: { method: 'PATCH', path: '/v1/notes/{noteId}' },
  },
  async (_context, input) => ok({ read: input }),
);
const withMoveNote = registerOperation(
  withUpdateNote,
  'moveNote',
  {
    ...writes,
    title: 'Move a note',
    description: 'Move a note to a shelf or a box.',
    input: t.Union([t.Object({ shelf: t.String() }, strict), t.Object({ box: t.String() }, strict)]),
    http: { method: 'POST', path: '/v1/moves' },
  },
  async (_context, input) => ok({ read: input }),
);
const withPutFile = registerOperation(
  withMoveNote,
  'putFile',
  {
    ...writes,
    title: 'Put a file',
    description: 'Keep the bytes of a file.',
    input: t.Object(
      {
        noteId: NoteId.schema,
        name: t.Optional(t.String()),
        pages: t.Optional(t.Integer()),
        tags: t.Optional(t.Array(t.String())),
        public: t.Optional(t.Boolean()),
      },
      strict,
    ),
    http: {
      method: 'PUT',
      path: '/v1/notes/{noteId}/file',
      body: 'bytes',
      headers: { name: 'x-file-name', pages: 'x-pages', tags: 'x-tags' },
    },
  },
  async (_context, input) => ok({ read: input }),
);
const withDeleteNote = registerOperation(
  withPutFile,
  'deleteNote',
  {
    ...writes,
    title: 'Delete a note',
    description: 'Delete a note.',
    input: t.Object({ noteId: NoteId.schema, expectedVersion: t.Optional(t.Integer()) }, strict),
    http: { method: 'DELETE', path: '/v1/notes/{noteId}' },
  },
  async (_context, input) => ok({ read: input }),
);
const dispatch = createTestHandler(withDeleteNote.build(), {
  basePath: '/api',
  verify: async () => ({ sub: 'user_1', client_id: 'web', org_id: 'org_1', scope: 'notes:notes:write' }),
});

/** What the service answers: what its handler read, or the refusal's status and errors. */
const send = async (method: string, path: string, body?: BodyInit, headers: Record<string, string> = {}) => {
  const response = await dispatch(
    new Request(`${ORIGIN}/api${path}`, {
      method,
      headers: { authorization: 'Bearer token', ...headers },
      ...(body === undefined ? {} : { body }),
    }),
    {},
  );
  const { read, errors } = (await response.json()) as Record<string, unknown>;
  return response.ok ? read : { status: response.status, errors };
};
const json = { 'content-type': 'application/json' };
const refused = (pointer: string, detail: string) => ({
  status: 400,
  errors: [{ pointer, detail }],
});

describe('a JSON operation', () => {
  it('reads its path and its body, whatever else the query says', async () => {
    expect(await send('PATCH', `/v1/notes/${known.note(1)}?utm_source=mail`, '{"text":"Hi"}', json)).toEqual({
      noteId: known.note(1),
      text: 'Hi',
    });
  });

  it.each([
    [`/v1/notes/${known.note(1)}?text=Hi`, '{}', '/text', 'must be sent in the body'],
    [`/v1/notes/${known.note(1)}?noteId=${known.note(2)}`, '{}', '/noteId', 'must be sent in the path'],
    [`/v1/notes/${known.note(1)}`, `{"noteId":"${known.note(2)}"}`, '/noteId', 'must be sent in the path'],
    [`/v1/notes/${known.note(1)}`, '{"text":', '', 'must be valid JSON'],
    [`/v1/notes/${known.note(1)}`, '["Hi"]', '', 'must be object'],
    [`/v1/notes/${known.note(1)}`, new Uint8Array([0xff]), '', 'must be UTF-8 text'],
  ])('refuses %s with the body %s', async (path, body, pointer, detail) => {
    expect(await send('PATCH', path, body, json)).toEqual(refused(pointer, detail));
  });

  it('knows the fields of a union', async () => {
    expect(await send('POST', '/v1/moves?box=b1', '{"shelf":"s1"}', json)).toEqual(
      refused('/box', 'must be sent in the body'),
    );
  });
});

describe('a DELETE', () => {
  const path = `/v1/notes/${known.note(1)}`;

  it('reads its fields from the path and the query, each as its kind', async () => {
    expect(await send('DELETE', `${path}?expectedVersion=3`)).toEqual({
      expectedVersion: 3,
      noteId: known.note(1),
    });
  });

  it('takes the empty object of an earlier web client', async () => {
    expect(await send('DELETE', path, '{}', json)).toEqual({ noteId: known.note(1) });
  });

  it('refuses a body, which would lose the version it states', async () => {
    expect(await send('DELETE', path, '{"expectedVersion":3}', json)).toEqual(
      refused('', 'must be empty: a DELETE reads its fields from its path and its query string'),
    );
  });
});

describe('a byte body', () => {
  const bytes = new Uint8Array([1, 2, 3]);

  it('reads its other fields from the query and the headers, each as its kind', async () => {
    const headers = { 'x-file-name': 'Report, final.pdf', 'x-pages': '12', 'x-tags': 'a, b' };
    expect(await send('PUT', `/v1/notes/${known.note(1)}/file?public=true`, bytes, headers)).toEqual({
      noteId: known.note(1),
      name: 'Report, final.pdf',
      pages: 12,
      tags: ['a', 'b'],
      public: true,
    });
  });

  it('reads a list whose values hold a long run of spaces in the time of any other', async () => {
    const padded = `a${' '.repeat(64 * 1024)}b`;
    expect(
      await send('PUT', `/v1/notes/${known.note(1)}/file`, bytes, { 'x-tags': `${padded} , c` }),
    ).toEqual({
      noteId: known.note(1),
      tags: [padded, 'c'],
    });
  }, 1000);

  it('names the field a header does not read as, and where a field goes', async () => {
    expect(await send('PUT', `/v1/notes/${known.note(1)}/file`, bytes, { 'x-pages': 'many' })).toEqual(
      refused('/pages', 'must be integer'),
    );
    expect(await send('PUT', `/v1/notes/${known.note(1)}/file?name=a.pdf`, bytes)).toEqual(
      refused('/name', 'must be sent in the x-file-name header'),
    );
    expect(await send('PUT', `/v1/notes/${known.note(1)}/file?noteId=${known.note(2)}`, bytes)).toEqual(
      refused('/noteId', 'must be sent in the path'),
    );
  });
});
