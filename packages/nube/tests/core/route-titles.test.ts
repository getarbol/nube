/**
 * A route's title, the OpenAPI `summary` and the MCP tool's title: the one it declares, or the first sentence
 * of its description. Its operation name still comes from its method and path.
 */
import { describe, expect, it } from 'vite-plus/test';

import { bindRoute } from '../../src/bind';
import { nube } from '../../src/core/application/builder';
import { defineHandler } from '../../src/core/application/handler';
import { createOpenApi } from '../../src/core/documents/openapi';
import { defineErrors } from '../../src/core/errors/errors';

const ORIGIN = 'https://notes.example.test';

const application = (options: { title?: string; description: string }) => {
  const base = nube<Record<string, string>>({
    name: 'notes',
    namespace: 'notes',
    title: 'Notes',
    version: '1',
    origin: ORIGIN,
    tokens: { audience: `${ORIGIN}/mcp` },
    errors: defineErrors({}),
  });
  const route = defineHandler({ ...options, openapi: true, handler: () => ({}) });
  return bindRoute(base, route, { method: 'GET', path: '/v1/summary', name: 'getSummary' }).build();
};

describe('route titles', () => {
  it('takes the first sentence of the description, without its period, when the route declares none', () => {
    const app = application({
      description: 'Returns one note of the caller organization. Answers NOTE_NOT_FOUND for any other.',
    });
    expect(app.operations.getSummary.title).toBe('Returns one note of the caller organization');
    const document = createOpenApi(app);
    expect(document).toMatchObject({
      paths: { '/v1/summary': { get: { summary: 'Returns one note of the caller organization' } } },
    });
  });

  it('keeps the title a route declares', () => {
    const app = application({ title: 'Get a note', description: 'Returns one note.' });
    expect(app.operations.getSummary.title).toBe('Get a note');
  });

  it('titles a one-sentence description with all of it', () => {
    const app = application({ description: 'Returns one note' });
    expect(app.operations.getSummary.title).toBe('Returns one note');
  });
});
