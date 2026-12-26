/**
 * Checks that a deployed starter answers as a person, a browser and an agent use it: the page and the caching of its
 * files, the health check, the OpenAPI document, and a refusal that says where to sign in. No token is needed.
 */
import { strict as assert } from 'node:assert';
import { setTimeout as delay } from 'node:timers/promises';

/** Waits until a new address answers: Cloudflare takes seconds to serve one everywhere. */
const reach = async (url: string): Promise<void> => {
  for (let tries = 0; tries < 30; tries += 1) {
    const response = await fetch(`${url}/health`).catch(() => undefined);
    if (response?.ok) {
      return;
    }
    await delay(2000);
  }
  throw new Error(`${url}/health did not answer within a minute.`);
};

/** Checks the API and the MCP server at `url`, an origin: they refuse who has no token, and say where to sign in. */
export const checkService = async (url: string, path: string): Promise<void> => {
  await reach(url);
  for (const refusing of [`/api${path}`, '/mcp']) {
    const refused = await fetch(`${url}${refusing}`);
    assert.equal(refused.status, 401, refusing);
    assert.equal(refused.headers.get('content-type'), 'application/problem+json');
    const metadata = /resource_metadata="([^"]+)"/.exec(refused.headers.get('www-authenticate') ?? '')?.[1];
    assert.ok(metadata, `${refusing} does not say where to sign in`);
    const described = await fetch(`${url}${new URL(metadata).pathname}`);
    const { resource } = (await described.json()) as { resource: string };
    assert.equal(new URL(resource).origin, new URL(metadata).origin);
  }
  console.info(`${url} serves the API and the MCP server.`);
};

/** Checks the starter served at `url`, an origin. */
export const checkApp = async (url: string): Promise<void> => {
  await reach(url);
  const page = await fetch(url);
  assert.equal(page.status, 200);
  assert.equal(page.headers.get('cache-control'), 'public, max-age=0, must-revalidate');
  assert.match(page.headers.get('content-security-policy') ?? '', /default-src 'self'/);
  const [script] = /\/assets\/[\w.-]+\.js/.exec(await page.text()) ?? [];
  assert.ok(script, 'the page names no script');
  const asset = await fetch(`${url}${script}`);
  assert.match(asset.headers.get('content-type') ?? '', /^text\/javascript/);
  assert.equal(asset.headers.get('cache-control'), 'public, max-age=31536000, immutable');

  // A Preview names the address it was reached at. Production names its configured origin.
  const openapi = (await (await fetch(`${url}/api/openapi.json`)).json()) as {
    servers: { url: string }[];
    paths: object;
  };
  assert.ok(openapi.servers[0]?.url.endsWith('/api'));
  assert.ok('/v1/greetings' in openapi.paths);
  console.info(`${url} serves the page, its files and the OpenAPI document.`);
  await checkService(url, '/v1/greetings');
};
