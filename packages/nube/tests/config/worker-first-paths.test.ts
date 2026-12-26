/**
 * The paths of a web app's origin that run the Worker before Cloudflare's static assets: everything else is
 * served from the build without invoking it.
 */
import { expect, it } from 'vite-plus/test';

import { workerFirstPaths } from '../../src/config/options';

const HTTP = { basePath: '/api', healthPath: '/health' };

it('names the API, OAuth discovery and the liveness path, the first two with what lies below them', () => {
  expect(workerFirstPaths(HTTP, { mcp: false, plainRoutes: [] })).toStrictEqual([
    '/api',
    '/api/*',
    '/.well-known',
    '/.well-known/*',
    '/health',
  ]);
});

it('names no path below the API, which Cloudflare refuses beside /api/*', () => {
  const paths = workerFirstPaths(
    { basePath: '/api', healthPath: '/api/health' },
    { mcp: false, plainRoutes: ['/api/webhooks/lab-results', '/apiary'] }
  );
  expect(paths).toStrictEqual(['/api', '/api/*', '/.well-known', '/.well-known/*', '/apiary']);
});

it('names what lies below the fixed part of a route with a parameter, and nothing it covers', () => {
  const plainRoutes = [
    '/webhooks/{provider}/{account}',
    '/webhooks/{provider}',
    '/webhooks/acme/{id}',
    '/webhooks/status',
    '/api/hooks/{id}',
  ];
  const paths = workerFirstPaths(HTTP, { mcp: false, plainRoutes });
  expect(paths.filter((path) => path.includes('hooks'))).toStrictEqual(['/webhooks/*']);
});

it('adds MCP when the project serves it, and each plain route once', () => {
  const paths = workerFirstPaths(HTTP, { mcp: true, plainRoutes: ['/status', '/status', '/health'] });
  expect(paths).toContain('/mcp');
  expect(paths).toContain('/mcp/*');
  expect(paths.filter((path) => path === '/status')).toHaveLength(1);
  expect(paths.filter((path) => path === '/health')).toHaveLength(1);
});

it('refuses more paths than Cloudflare takes, and says what to do', () => {
  const plainRoutes = Array.from({ length: 100 }, (_, index) => `/hooks/${index}`);
  expect(() => workerFirstPaths(HTTP, { mcp: false, plainRoutes })).toThrow(/assets\.runWorkerFirst/);
  expect(workerFirstPaths(HTTP, { mcp: false, plainRoutes: plainRoutes.slice(0, 95) })).toHaveLength(100);
});
