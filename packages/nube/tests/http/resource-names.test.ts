/**
 * Names by resource: what `resourceNames` publishes in OpenAPI, what it refuses, and the web client that
 * nests its methods.
 */
import { describe, expect, it } from 'bun:test';

import { defineErrors, defineHandler, defineId, List, nube, t } from '../../src';
import { bindRoute } from '../../src/bind';
import { createApiClient } from '../../src/client';
import { createOpenApi } from '../../src/core/documents/openapi';
import type { HttpMethod } from '../../src/core/http/names';
import { routeName } from '../../src/core/http/names';

const EditId = defineId('edit');
const Edit = t.Object({ id: EditId.schema, object: EditId.object }, { $id: 'Edit' });

/** An application of these routes, published, by method and path. */
const createApplication = (
  routes: readonly (readonly [method: HttpMethod, path: string, operationId?: string])[],
  resourceNames?: boolean,
) => {
  const base = nube({
    name: 'notebook',
    namespace: 'notebook',
    title: 'Notebook',
    version: '1',
    origin: 'https://notebook.example.test',
    tokens: {},
    errors: defineErrors({}),
    ...(resourceNames === undefined ? {} : { resourceNames }),
  });
  const bound = routes.map(([method, path, operationId]) => {
    const parameters = [...path.matchAll(/\{(\w+)\}/gv)].map(([, name = '']) => [name, t.String()]);
    const answer = path.endsWith('/history') ? List(Edit) : { ok: t.Boolean() };
    const route = defineHandler({
      title: `${method} ${path}`,
      description: 'Do it.',
      permissions: false,
      openapi: true,
      input: Object.fromEntries(parameters),
      output: answer,
      ...(operationId ? { operationId } : {}),
      handler: () => ({ ok: true }),
    } as never);
    return bindRoute(base, route, { method, path, name: routeName(method, path) } as never);
  });
  return base.mount(...(bound as unknown as [never])).build();
};
/** The `operationId` of each operation of the document. */
const listIds = (app: ReturnType<typeof createApplication>) => {
  const { paths } = createOpenApi(app) as unknown as {
    paths: Record<string, Record<string, { operationId: string }>>;
  };
  return Object.values(paths).flatMap((methods) =>
    Object.values(methods).map(({ operationId }) => operationId),
  );
};

const ROUTES = [
  ['GET', '/v1/notes'],
  ['GET', '/v1/notes/{noteId}/versions/{versionId}'],
  ['GET', '/v1/notes/{noteId}/history'],
  ['POST', '/v1/notes/{noteId}/archive'],
  ['POST', '/v1/notes/{noteId}/summary', 'createNoteSummary'],
] as const;

describe('resourceNames', () => {
  it('names each route by its resources in OpenAPI, and its schemas as before', () => {
    const app = createApplication(ROUTES, true);
    expect(listIds(app)).toEqual([
      'notes.list',
      'notes.versions.get',
      'notes.history.list',
      'notes.archive',
      'notes.createSummary',
    ]);
    expect(Object.keys(app.operations)).toContain('getNoteVersion');
    expect(JSON.stringify(createOpenApi(app))).toContain('#/components/schemas/GetNoteVersionResult');
  });

  it('changes no name unless a project asks', () => {
    const names = ['listNotes', 'getNoteVersion', 'getNoteHistory', 'archiveNote', 'createNoteSummary'];
    expect(listIds(createApplication(ROUTES))).toEqual(names);
    expect(listIds(createApplication(ROUTES, false))).toEqual(names);
  });

  it('refuses two routes with one name', () => {
    const routes = [
      ['GET', '/v1/notes/{noteId}/versions'],
      ['GET', '/v1/notes/versions'],
    ] as const;
    expect(() => createApplication(routes, true)).toThrow(
      'Operations "listNoteVersions" and "listNotesVersions" are both notes.versions.list by resource. Give one of them an operationId of its own.',
    );
  });

  it('refuses a method with the name of a resource', () => {
    const summary = [
      ['GET', '/v1/notes/{noteId}/summary'],
      ['POST', '/v1/notes/{noteId}/summary'],
    ] as const;
    expect(() => createApplication(summary, true)).toThrow(
      'Operation "summaryNote": notes.summary is also a resource with operations of its own. Give the operation an operationId of its own.',
    );
    expect(() => createApplication(summary)).not.toThrow();
  });
});

it('gives the web client a method in the resource of each route, whose queries belong to the group', async () => {
  const asked: string[] = [];
  const route = (name: string, path: string, effect: string) => ({
    name,
    path,
    method: effect === 'read' ? 'GET' : 'POST',
    input: { type: 'object', properties: {} },
    invalidates: [],
    errors: [],
    effect,
  });
  const versions = {
    list: route('listNoteVersions', '/v1/notes/{noteId}/versions', 'read'),
    restore: route('restoreNoteVersion', '/v1/notes/{noteId}/versions/{versionId}/restore', 'write'),
  };
  type Call = (input: object) => Promise<unknown>;
  type Options = { queryKey: readonly unknown[]; queryFn: () => Promise<unknown> };
  const api = createApiClient<{
    notes: {
      queryKey: string[];
      versions: {
        list: Call & { queryOptions: (input: object) => Options };
        restore: Call & { mutationOptions: () => { mutationKey: string[]; meta: object } };
      };
    };
  }>(
    { base: '/api', problems: {}, groups: { notes: { versions } } },
    {
      origin: 'https://notebook.example.test',
      getAccessToken: async () => 'token',
      fetch: async (url) => {
        asked.push(new URL(String(url)).pathname);
        return Response.json({ ok: true });
      },
    },
  );
  await api.notes.versions.list({ noteId: 'a' });
  await api.notes.versions.restore({ noteId: 'a', versionId: 'b' });
  expect(asked).toEqual(['/api/v1/notes/a/versions', '/api/v1/notes/a/versions/b/restore']);
  expect(api.notes.queryKey).toEqual(['notes']);
  expect(api.notes.versions.list.queryOptions({ noteId: 'a' }).queryKey).toEqual([
    'notes',
    'listNoteVersions',
    { noteId: 'a' },
  ]);
  expect(api.notes.versions.restore.mutationOptions()).toMatchObject({
    mutationKey: ['notes', 'restoreNoteVersion'],
    meta: { invalidates: [['notes']] },
  });
});
