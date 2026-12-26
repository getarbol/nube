/** Direct composition uses the file project's declarations, permission defaults and execution pipeline. */
import { expect, it, vi } from 'vite-plus/test';

import { defineHandler, defineScopes, defineTool, nube, ok, standardErrors, t } from '../../src';
import { bindRoute, bindTool } from '../../src/bind';
import { createTestHandler, operationMatchesScopes } from '../../src/testing';

const origin = 'https://notes.example.test';
const Scope = defineScopes('notes', { notes: ['read', 'export'] });
const permissions = [Scope.NOTES_READ, Scope.NOTES_EXPORT] as const;

it('checks all permissions by default when composing a Worker directly', async () => {
  const base = nube({
    name: 'notes',
    namespace: 'notes',
    title: 'Notes',
    version: '1',
    origin,
    tokens: { audience: `${origin}/mcp` },
    errors: standardErrors,
  });
  expect('operation' in base).toBe(false);
  const summary = defineHandler({
    description: 'Count the notes in the export.',
    permissions,
    output: { count: t.Integer() },
    handler: () => ({ count: 0 }),
  });
  const tool = defineTool({
    description: 'Check whether the caller can read or export notes.',
    effect: 'read',
    permissions,
    scopeMatch: 'any',
    output: { allowed: t.Boolean() },
    handler: () => ({ allowed: true }),
  });
  const summaryRoute = bindRoute(base, summary, {
    method: 'GET',
    path: '/v1/notes/summary',
    name: 'getSummary',
  });
  const app = base.mount(summaryRoute, bindTool(base, tool, 'check-access')).build();
  expect(app.operations.getSummary).toMatchObject({ scope: permissions, scopeMatch: 'all' });
  expect(app.operations.checkAccess).toMatchObject({ scope: permissions, scopeMatch: 'any' });
  const dispatch = createTestHandler(app, {
    basePath: '/api',
    verify: async (token) => ({
      sub: 'user_reader',
      org_id: 'org_notes',
      aud: `${origin}/api`,
      client_id: 'client_example',
      permissions: token === 'both' ? permissions : [Scope.NOTES_READ],
    }),
  });
  for (const [token, status] of [
    ['read', 403],
    ['both', 200],
  ] as const) {
    const request = new Request(`${origin}/api/v1/notes/summary`, {
      headers: { authorization: `Bearer ${token}` },
    });
    const response = await dispatch(request, {});
    expect(response.status).toBe(status);
  }
  expect(operationMatchesScopes(app.operations.checkAccess, [Scope.NOTES_READ])).toBe(true);
  const other = nube({ ...base.definition, name: 'other' });
  expect(() =>
    other.mount(bindRoute(base, summary, { method: 'GET', path: '/v1/notes', name: 'getSummary' }))
  ).toThrow('Resource groups must derive from the same application.');
  // One call or two, an operation is declared once. The type refuses what the builder already has.
  expect(() => base.mount(summaryRoute, summaryRoute)).toThrow('Duplicate operation: getSummary');
  // @ts-expect-error -- getSummary is mounted already.
  expect(() => base.mount(summaryRoute).mount(summaryRoute)).toThrow('Duplicate operation: getSummary');
});

it('refuses a contract field it does not know, so a misspelled permission is never ignored', () => {
  const contract = { description: 'Count the notes.', output: { count: t.Integer() } };
  const handler = () => ({ count: 0 });
  const misspelled = { ...contract, permisions: permissions, handler } as never;
  expect(() => defineHandler(misspelled)).toThrow('defineHandler does not take permisions. It takes input,');
  const routeOnly = { ...contract, effect: 'read', openapi: true, handler } as never;
  expect(() => defineTool(routeOnly)).toThrow('defineTool does not take openapi.');
});

it('runs the handler with the input its schema checked, whatever the project puts in its place later', async () => {
  const received = vi.fn();
  const base = nube({
    name: 'notes',
    namespace: 'notes',
    title: 'Notes',
    version: '1',
    origin,
    tokens: {},
    errors: standardErrors,
  });
  const count = defineHandler({
    description: 'Count the notes of a folder.',
    permissions: false,
    input: { folder: t.String() },
    output: { count: t.Integer() },
    handler: () => ({ count: 0 }),
  });
  const app = base
    .mount(bindRoute(base, count, { method: 'GET', path: '/v1/notes', name: 'countNotes' }))
    .build();
  // A manifest composed by hand, whose middleware receives the very object the call was prepared with.
  const operation = {
    ...app.operations.countNotes,
    pipeline: undefined,
    execute(this: unknown, _context: unknown, input: unknown) {
      received(this === operation, input);
      return Promise.resolve(ok({ count: 0 }));
    },
  };
  const replaceInput = (context: { input: unknown }, next: () => Promise<unknown>) => {
    context.input = { folder: 7 };
    return next();
  };
  const composed = { ...app, middleware: [replaceInput], operations: { countNotes: operation } };
  const dispatch = createTestHandler(composed as never, {
    verify: async () => ({ sub: 'user_reader', org_id: 'org_notes', client_id: 'client_example' }),
  });
  const request = new Request(`${origin}/v1/notes?folder=inbox`, {
    headers: { authorization: 'Bearer any' },
  });
  expect((await dispatch(request, {})).status).toBe(200);
  expect(received).toHaveBeenCalledWith(true, { folder: 'inbox' });
});
