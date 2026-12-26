/**
 * Checks that a deployed starter answers as a person, a browser and an agent use it: the page and the caching of its
 * files, the health check, the OpenAPI document, and a refusal that says where to sign in. No token is needed. An example
 * is also called with its API key, over its MCP server.
 */
import { strict as assert } from 'node:assert';
import { setTimeout as delay } from 'node:timers/promises';

/**
 * Asks until the answer has this status. Cloudflare takes seconds to serve a new address or a new version everywhere, and until
 * then the version before it answers, which knows only its own key.
 */
const reach = async (address: string, status = 200, init: RequestInit = {}): Promise<Response> => {
  let answered = 'nothing';
  for (let tries = 0; tries < 30; tries += 1) {
    const response = await fetch(address, init).catch(() => undefined);
    if (response?.status === status) {
      return response;
    }
    answered = response ? `${response.status} ${await response.text()}` : 'nothing';
    await delay(2000);
  }
  throw new Error(`${address} did not answer ${status} within a minute. It answered ${answered}`);
};

/** Checks the API and the MCP server at `url`, an origin: they refuse who has no token, and say where to sign in. */
export const checkService = async (url: string, path: string): Promise<void> => {
  await reach(`${url}/health`);
  for (const refusing of [`/api${path}`, '/mcp']) {
    const refused = await reach(`${url}${refusing}`, 401);
    assert.equal(refused.headers.get('content-type'), 'application/problem+json');
    const metadata = /resource_metadata="([^"]+)"/.exec(refused.headers.get('www-authenticate') ?? '')?.[1];
    assert.ok(metadata, `${refusing} does not say where to sign in`);
    const described = await fetch(`${url}${new URL(metadata).pathname}`);
    const { resource } = (await described.json()) as { resource: string };
    assert.equal(new URL(resource).origin, new URL(metadata).origin);
  }
  console.info(`${url} serves the API and the MCP server.`);
};

/** Calls a tool of the MCP server at `url` with an API key, as an agent does, and answers what it said, as text. */
export const callTool = async (
  url: string,
  key: string,
  name: string,
  input: Readonly<Record<string, unknown>>
): Promise<string> => {
  const answer = await reach(`${url}/mcp`, 200, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${key}`,
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: { name, arguments: input },
    }),
  });
  return await answer.text();
};

/** Checks the starter served at `url`, an origin. */
export const checkApp = async (url: string): Promise<void> => {
  await reach(`${url}/health`);
  const page = await reach(url);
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
