/**
 * Checks that a deployed starter answers as a person, a browser and an agent use it: the page and the caching
 * of its files, the health check, the OpenAPI document, and a refusal that says where to sign in. No token is
 * needed. An example is also called with its API key, over its MCP server.
 */
import { strict as assert } from 'node:assert';
import { setTimeout as delay } from 'node:timers/promises';

/**
 * Tries again until `attempt` passes, for a minute. Cloudflare takes seconds to serve a new address or a new
 * version everywhere, and a Durable Object of a new Preview answers `internal error` until its storage is
 * ready.
 */
export const eventually = async <T>(attempt: () => Promise<T>): Promise<T> => {
  const deadline = performance.now() + 60_000;
  for (;;) {
    try {
      return await attempt();
    } catch (error) {
      if (performance.now() > deadline) {
        throw error;
      }
    }
    await delay(2000);
  }
};

/** The answer of an address, once it has this status. */
const reach = async (address: string, status = 200): Promise<Response> =>
  await eventually(async () => {
    const response = await fetch(address);
    assert.equal(response.status, status, address);
    return response;
  });

/**
 * Whether Cloudflare Access sends who opens `url`, an origin, to sign in. Its page is a `200`, so a check
 * that followed the redirect would take it for the answer of the app.
 */
export const isBehindAccess = async (url: string): Promise<boolean> =>
  await eventually(async () => {
    const answer = await fetch(`${url}/health`, { redirect: 'manual' });
    const signIn = URL.parse(answer.headers.get('location') ?? '')?.hostname.endsWith(
      '.cloudflareaccess.com',
    );
    assert.ok(signIn || answer.ok, `${url}/health answered ${answer.status}`);
    return signIn === true;
  });

/**
 * Checks the API and the MCP server at `url`, an origin: they refuse who has no token, and say where to sign
 * in.
 */
export const checkService = async (url: string, path: string): Promise<void> => {
  await reach(`${url}/health`);
  for (const refusing of [`/api${path}`, '/mcp']) {
    const refused = await reach(`${url}${refusing}`, 401);
    assert.equal(refused.headers.get('content-type'), 'application/problem+json');
    const metadata = /resource_metadata="([^"]+)"/v.exec(refused.headers.get('www-authenticate') ?? '')?.[1];
    assert.ok(metadata, `${refusing} does not say where to sign in`);
    const described = await fetch(`${url}${new URL(metadata).pathname}`);
    const { resource } = (await described.json()) as { resource: string };
    assert.equal(new URL(resource).origin, new URL(metadata).origin);
  }
  console.info(`${url} serves the API and the MCP server.`);
};

/**
 * Calls a tool of the MCP server at `url` with an API key, as an agent does, and answers what it said, as
 * text.
 */
export const callTool = async (
  url: string,
  key: string,
  name: string,
  input: Readonly<Record<string, unknown>>,
): Promise<string> => {
  const answer = await fetch(`${url}/mcp`, {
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
  const text = await answer.text();
  assert.equal(answer.status, 200, text);
  return text;
};

/** Checks the starter served at `url`, an origin. */
export const checkApp = async (url: string): Promise<void> => {
  await reach(`${url}/health`);
  // While a new version reaches every place, its page may name a file that the one before does not have.
  await eventually(async () => {
    const page = await fetch(url);
    assert.equal(page.status, 200, url);
    assert.equal(page.headers.get('cache-control'), 'public, max-age=0, must-revalidate');
    assert.match(page.headers.get('content-security-policy') ?? '', /default-src 'self'/v);
    const [script] = /\/assets\/[\w.\-]+\.js/v.exec(await page.text()) ?? [];
    assert.ok(script, 'the page names no script');
    const asset = await fetch(`${url}${script}`);
    assert.match(asset.headers.get('content-type') ?? '', /^text\/javascript/v);
    assert.equal(asset.headers.get('cache-control'), 'public, max-age=31536000, immutable');
  });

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
