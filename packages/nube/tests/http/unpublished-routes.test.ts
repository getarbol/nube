/**
 * A route without `openapi: true` stays out of the published contract and nothing else: it is served,
 * scope-checked, named in OAuth discovery and called by the generated client like any other, whatever its path.
 */
import { describe, expect, it } from 'vite-plus/test';

import { defineErrors, nube, ok, t } from '../../src';
import type { OperationName } from '../../src/client';
import { registerOperation } from '../../src/core/application/builder';
import { createOpenApi } from '../../src/core/documents/openapi';
import { createTestHandler } from '../../src/testing';

const ORIGIN = 'https://notes.example.test';
const Empty = t.Object({}, { additionalProperties: false });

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
  const withListNotes = registerOperation(
    base,
    'listNotes',
    {
      scope: 'notes:notes:read',
      title: 'List notes',
      description: 'List the notes.',
      effect: 'read',
      input: Empty,
      output: Empty,
      http: { method: 'GET', path: '/v1/notes' },
      openapi: true,
    },
    async () => ok({})
  );
  const withReindexNotes = registerOperation(
    withListNotes,
    'reindexNotes',
    {
      scope: 'notes:admin:reindex',
      title: 'Reindex notes',
      description: 'Rebuild the search index.',
      effect: 'write',
      input: Empty,
      output: Empty,
      http: { method: 'POST', path: '/v1/internal/reindex' },
    },
    async () => ok({})
  );
  const withNoteStats = registerOperation(
    withReindexNotes,
    'noteStats',
    {
      scope: 'notes:admin:stats',
      title: 'Note statistics',
      description: 'Count the notes.',
      effect: 'read',
      input: Empty,
      output: Empty,
      http: { method: 'GET', path: '/v2/internal/notes/stats' },
    },
    async () => ok({})
  );
  return withNoteStats.build();
};

describe('a route that is not published', () => {
  const app = application();

  it('stays out of the OpenAPI document', () => {
    const paths = Object.keys(createOpenApi(app).paths as object);
    expect(paths).toEqual(['/v1/notes']);
  });

  it('names its scopes in the protected-resource metadata, wherever its path is', async () => {
    const dispatch = createTestHandler(app, { basePath: '/api' });
    const response = await dispatch(new Request(`${ORIGIN}/.well-known/oauth-protected-resource/api`), {});
    const metadata = (await response.json()) as { scopes_supported: string[] };
    expect(metadata.scopes_supported).toEqual([
      'notes:notes:read',
      'notes:admin:reindex',
      'notes:admin:stats',
    ]);
  });

  it('is served to a token with its scope, and refuses one without it', async () => {
    const dispatch = createTestHandler(app, {
      basePath: '/api',
      verify: async (token) => ({
        sub: 'user_1',
        client_id: 'client_ops',
        org_id: 'org_1',
        scope: token === 'admin' ? 'notes:admin:reindex' : 'notes:notes:read',
      }),
    });
    const call = (token: string) =>
      dispatch(
        new Request(`${ORIGIN}/api/v1/internal/reindex`, {
          method: 'POST',
          headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
          body: '{}',
        }),
        {}
      );
    expect((await call('admin')).status).toBe(200);
    expect((await call('reader')).status).toBe(403);
  });

  it('is an operation of the generated client', () => {
    const names: OperationName<typeof app>[] = ['listNotes', 'reindexNotes', 'noteStats'];
    expect(names).toHaveLength(3);
  });
});
