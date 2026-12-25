/**
 * A route that changed its method or its path: a file that only exports the route it became keeps the former address
 * answering, with that route's contract, scope and effect, and no document or tool names it.
 */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { afterEach, describe, expect, it } from 'vite-plus/test';

import { defineErrors, defineHandler, nube, t } from '../../src';
import { bindRoute } from '../../src/bind';
import { createOpenApi } from '../../src/core/documents/openapi';
import { createTestHandler } from '../../src/testing';
import { prepareProject } from '../../src/tooling/prepare';

const ORIGIN = 'https://notes.example.test';
const NOTES = '/v1/notes/lookup';

const lookup = defineHandler({
  operationId: 'lookupNotes',
  description: 'Look up the notes of a member.',
  openapi: true,
  mcp: 'lookup_notes',
  input: {
    member: t.String({ pattern: '^[0-9]+$', description: 'The number of the member.' }),
    tags: t.Optional(t.Array(t.String(), { description: 'The tags a note must have.' })),
  },
  output: {
    member: t.String({ description: 'The number of the member.' }),
    tags: t.Array(t.String({ description: 'A tag.' }), { description: 'The tags asked for.', maxItems: 20 }),
  },
  handler: ({ input }) => ({ member: input.member, tags: input.tags ?? [] }),
});

const application = () => {
  const base = nube<Record<string, string>>({
    name: 'notes',
    namespace: 'notes',
    title: 'Notes',
    version: '1',
    origin: ORIGIN,
    tokens: { audience: `${ORIGIN}/mcp` },
    errors: defineErrors({}),
  });
  return base
    .mount(
      bindRoute(base, lookup, { method: 'GET', path: NOTES, name: 'getNotesLookup' }),
      bindRoute(base, lookup, {
        method: 'POST',
        path: NOTES,
        name: 'getNotesLookup',
        became: { method: 'GET', path: NOTES },
      })
    )
    .build();
};

const call = async (path: string, init: RequestInit = {}, scope = 'notes:notes:read') => {
  const handler = createTestHandler(application(), {
    basePath: '/api',
    verify: async () => ({ sub: 'user_1', client_id: 'web', org_id: 'org_1', scope }),
  });
  const headers = { authorization: 'Bearer reader', 'content-type': 'application/json' };
  const response = await handler(new Request(`${ORIGIN}/api${path}`, { ...init, headers }), {});
  return { status: response.status, body: (await response.json()) as Record<string, unknown> };
};
const post = (body: unknown): RequestInit => ({ method: 'POST', body: JSON.stringify(body) });

describe('a route that moved', () => {
  it('answers the same at both addresses, each with the input its method carries', async () => {
    const now = await call(`${NOTES}?member=0123&tags=a,b`);
    const before = await call(NOTES, post({ member: '0123', tags: ['a', 'b'] }));
    expect(now).toEqual({ status: 200, body: { member: '0123', tags: ['a', 'b'] } });
    expect(before).toEqual(now);
  });

  it('checks the same input and asks for the same scope, though its method would write', async () => {
    expect(await call(NOTES, post({ member: 'abc' }))).toMatchObject({ status: 400 });
    expect(await call(NOTES, post({ member: '0123' }), 'notes:notes:write')).toMatchObject({ status: 403 });
    const { lookupNotesByPost } = application().operations;
    expect(lookupNotesByPost).toMatchObject({ effect: 'read', http: { method: 'POST', path: NOTES } });
  });

  it('is named by nothing a new caller reads', () => {
    const app = application();
    expect(Object.keys(app.operations)).toEqual(['lookupNotes', 'lookupNotesByPost']);
    expect(app.operations.lookupNotesByPost).not.toHaveProperty('mcp');
    const { paths } = createOpenApi(app) as { paths: Record<string, object> };
    expect(Object.keys(paths[NOTES] ?? {})).toEqual(['get']);
  });
});

describe('the file of a former address', () => {
  const made: string[] = [];
  afterEach(() => {
    for (const directory of made.splice(0)) {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  const CONTRACT = [
    "import { defineHandler } from '@arbol-ai/nube';",
    "export default defineHandler({ description: 'A note.', handler: () => ({}) });",
    '',
  ].join('\n');

  /** The generated application of a project with these routes, and the name each file's operation has. */
  const prepare = (routes: Record<string, string>) => {
    const root = mkdtempSync(join(tmpdir(), 'nube-moved-'));
    made.push(root);
    for (const [path, text] of Object.entries(routes)) {
      mkdirSync(dirname(join(root, 'routes/v1', path)), { recursive: true });
      writeFileSync(join(root, 'routes/v1', path), text);
    }
    const { operations } = prepareProject(root, 'production', {
      application: {
        name: 'notes',
        namespace: 'notes',
        title: 'Notes',
        version: '1.0.0',
        origin: ORIGIN,
        tokens: { audience: `${ORIGIN}/mcp` },
      },
      worker: { http: { basePath: '/api', healthPath: '/health' }, webApp: false },
      env: { production: {}, development: {} },
    });
    return { app: readFileSync(join(root, '.nube/app.ts'), 'utf-8'), operations };
  };

  it('binds the route it exports, whether the method or the path is another', () => {
    const { app, operations } = prepare({
      'notes/lookup.get.ts': CONTRACT,
      'notes/lookup.post.ts': "/** Its method before. */\nexport { default } from './lookup.get';\n",
      'notes/$noteId/index.delete.ts': CONTRACT,
      'notes/$noteId/remove.post.ts': "export { default } from './index.delete.ts';\n",
    });
    expect(app).toContain(
      `{ method: "POST", path: "/v1/notes/lookup", name: "getNotesLookup", became: { method: "GET", path: "/v1/notes/lookup" } }`
    );
    expect(app).toContain(
      `{ method: "POST", path: "/v1/notes/{noteId}/remove", name: "deleteNote", became: { method: "DELETE", path: "/v1/notes/{noteId}" } }`
    );
    // A refusal names its operation, and the file is found by that name.
    expect(operations.map(({ operation, file }) => [operation, file])).toStrictEqual([
      ['deleteNote', 'routes/v1/notes/$noteId/index.delete.ts'],
      ['deleteNoteByPost', 'routes/v1/notes/$noteId/remove.post.ts'],
      ['getNotesLookup', 'routes/v1/notes/lookup.get.ts'],
      ['getNotesLookupByPost', 'routes/v1/notes/lookup.post.ts'],
    ]);
  });

  it('finds the file of an operation by the operationId its contract states', () => {
    const { operations } = prepare({
      'notes/lookup.get.ts': CONTRACT.replace('{ description', "{ operationId: 'findNotes', description"),
      'notes/lookup.post.ts': "export { default } from './lookup.get';\n",
    });
    expect(operations.map(({ operation }) => operation)).toStrictEqual(['findNotes', 'findNotesByPost']);
  });

  it.each([
    ['a module that is no route', "export { default } from '../../lib/notes';\n"],
    ['another former address', "export { default } from './older.post';\n"],
  ])('refuses %s', (_, text) => {
    const routes = {
      'notes/lookup.get.ts': CONTRACT,
      'notes/older.post.ts': "export { default } from './lookup.get';\n",
      'notes/lookup.post.ts': text,
    };
    expect(() => prepare(routes)).toThrow(
      'which declares no route. A route that moved exports the one it became'
    );
  });
});
