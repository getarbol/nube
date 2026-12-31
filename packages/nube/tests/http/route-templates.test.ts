/**
 * Two route templates of one method: which ones a router takes together, and which it refuses for matching
 * one path.
 */
import { describe, expect, it } from 'bun:test';

import { createHttpRouteResolver } from '../../src/core/http/paths';

/** The router of these `GET` templates, declared in this order. */
const router = (...paths: string[]) =>
  createHttpRouteResolver(paths.map((path) => ({ http: { method: 'GET' as const, path } })));

describe('createHttpRouteResolver', () => {
  it.each([
    ['/v1/notes/{noteId}/archive', '/v1/notes/recent/{view}', 'notes/recent/archive'],
    ['/v1/{collection}/archive', '/v1/notes/{noteId}', 'notes/archive'],
    ['/v1/notes/{noteId}', '/v1/{collection}/{id}', 'notes/{noteId}'],
  ])('refuses %s beside %s, which both match %s', (first, second, path) => {
    const refusal = `GET ${first} and GET ${second} both match /v1/${path}, so nothing says which one answers. Rename one`;
    expect(() => router('/v1/tasks/{taskId}/files/{fileId}', first, second)).toThrow(refusal);
  });

  it('takes templates that differ in a written segment or in their length, and a fixed route beside a template', () => {
    const routes = router(
      '/v1/notes/{noteId}',
      '/v1/notes/recent',
      '/v1/notes/{noteId}/files',
      '/v1/notes/{noteId}/files/{fileId}',
      '/v1/notes/{noteId}/links/{linkId}',
      '/v1/tasks/{taskId}',
    );
    const reached = ['notes/7', 'notes/recent', 'notes/7/files/1', 'notes/7/links/1', 'tasks/7', 'tasks'];
    expect(reached.map((path) => routes.match('GET', `/v1/${path}`)?.path)).toStrictEqual([
      '/v1/notes/{noteId}',
      '/v1/notes/recent',
      '/v1/notes/{noteId}/files/{fileId}',
      '/v1/notes/{noteId}/links/{linkId}',
      '/v1/tasks/{taskId}',
      undefined,
    ]);
  });
});
