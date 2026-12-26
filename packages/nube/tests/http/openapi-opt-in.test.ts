/**
 * The OpenAPI document lists only the routes that say `openapi: true`, as MCP lists only the operations that
 * name a tool. Without a published route the Worker serves no document and links none.
 */
import { describe, expect, it } from 'vite-plus/test';

import { defineErrors, nube, ok, t } from '../../src';
import { registerOperation } from '../../src/core/application/builder';
import { createOpenApi } from '../../src/core/documents/openapi';
import { createTestHandler } from '../../src/testing';
import { assertValidOpenApi } from '../../src/tooling/openapi';

const ORIGIN = 'https://notes.example.test';
const Empty = t.Object({}, { additionalProperties: false });

/** An application with a published route when `publish` is true, and a route nobody publishes. */
const application = (publish: boolean) => {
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
      ...(publish ? { openapi: true } : {}),
    },
    async () => ok({})
  );
  const withExportNotes = registerOperation(
    withListNotes,
    'exportNotes',
    {
      scope: 'notes:notes:export',
      title: 'Export notes',
      description: 'Export the notes.',
      effect: 'write',
      input: Empty,
      output: Empty,
      http: { method: 'POST', path: '/v1/notes/export' },
    },
    async () => ok({})
  );
  return withExportNotes.build();
};

describe('openapi: true', () => {
  it('lists the routes that say it, and no other', () => {
    const document = createOpenApi(application(true));
    const paths = Object.keys(document.paths as object);

    expect(paths).toEqual(['/v1/notes']);
  });

  it('writes valid OpenAPI 3.1 and refuses a broken document', async () => {
    const document = createOpenApi(application(true));
    await expect(assertValidOpenApi('openapi.json', document)).resolves.toBeUndefined();

    const broken = { ...document, paths: { '/v1/notes': { get: { responses: 'none' } } } };
    await expect(assertValidOpenApi('openapi.json', broken)).rejects.toThrow(
      /^openapi\.json is not valid OpenAPI 3\.1: /
    );
  });

  it('serves the document and links it when a route is published', async () => {
    const dispatch = createTestHandler(application(true), { basePath: '/api' });
    const document = await dispatch(new Request(`${ORIGIN}/api/openapi.json`), {});
    const index = (await (await dispatch(new Request(`${ORIGIN}/api/`), {})).json()) as { openapi?: string };
    const metadata = (await (
      await dispatch(new Request(`${ORIGIN}/.well-known/oauth-protected-resource/api`), {})
    ).json()) as { resource_documentation?: string };

    expect(document.status).toBe(200);
    expect(index.openapi).toBe('/api/openapi.json');
    expect(metadata.resource_documentation).toBe(`${ORIGIN}/api/openapi.json`);
  });

  it('serves no document and links none when no route is published', async () => {
    const dispatch = createTestHandler(application(false), { basePath: '/api' });
    const json = await dispatch(new Request(`${ORIGIN}/api/openapi.json`), {});
    const yaml = await dispatch(new Request(`${ORIGIN}/api/openapi.yaml`), {});
    const index = (await (await dispatch(new Request(`${ORIGIN}/api/`), {})).json()) as Record<
      string,
      unknown
    >;
    const metadata = (await (
      await dispatch(new Request(`${ORIGIN}/.well-known/oauth-protected-resource/api`), {})
    ).json()) as Record<string, unknown>;

    expect(json.status).toBe(404);
    expect(yaml.status).toBe(404);
    expect(index).not.toHaveProperty('openapi');
    expect(metadata).not.toHaveProperty('resource_documentation');
  });

  it('lists only published routes in the references for agents', async () => {
    const dispatch = createTestHandler(application(true), { basePath: '/api' });
    const index = await (await dispatch(new Request(`${ORIGIN}/api/llms.txt`), {})).text();
    const unpublished = await dispatch(new Request(`${ORIGIN}/api/operations/exportNotes.md`), {});

    expect(index).toContain('listNotes');
    expect(index).not.toContain('exportNotes');
    expect(unpublished.status).toBe(404);
  });

  it('still serves an unpublished route to a token with its scope', async () => {
    const dispatch = createTestHandler(application(false), {
      basePath: '/api',
      verify: async () => ({
        sub: 'user_1',
        client_id: 'client_1',
        org_id: 'org_1',
        scope: 'notes:notes:export',
      }),
    });
    const response = await dispatch(
      new Request(`${ORIGIN}/api/v1/notes/export`, {
        method: 'POST',
        headers: { authorization: 'Bearer token', 'content-type': 'application/json' },
        body: '{}',
      }),
      {}
    );

    expect(response.status).toBe(200);
  });
});
