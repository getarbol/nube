/** Runs the starter from its workspace root and reads its first page as a person and an MCP client. */
import { strict as assert } from 'node:assert';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import type { Readable } from 'node:stream';
import { parseEnv, stripVTControlCharacters } from 'node:util';

import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';

/** Reads the actual local MCP endpoint from Vite's startup hint, including its ephemeral port. */
const inspectorEndpoint = async (stdout: Readable) => {
  const lines = createInterface({ input: stdout, signal: AbortSignal.timeout(45_000) });
  for await (const line of lines) {
    const [, endpoint] =
      /MCP Inspector: .* --server-url (http:\/\/127\.0\.0\.1:\d+\/mcp) --transport http/v.exec(
        stripVTControlCharacters(line),
      ) ?? [];
    if (endpoint) {
      return new URL(endpoint);
    }
  }
  throw new Error('The workspace dev server did not print its MCP Inspector address.');
};

/** Starts the README's dev command after install, when the workspace still has just its first app. */
export const checkStarterGreetings = async (root: string, app: string) => {
  const child = spawn('bun', ['run', 'dev', '--host', '127.0.0.1', '--port', '0'], {
    cwd: root,
    detached: true,
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  assert.ok(child.pid);
  const client = new Client({ name: 'starter-check', version: '1' });
  try {
    const { DEVELOPMENT_TOKEN: key } = parseEnv(readFileSync(join(app, '.dev.vars'), 'utf-8'));
    assert.ok(key, 'The starter did not create its local development token.');
    const endpoint = await inspectorEndpoint(child.stdout);
    child.stdout.resume();
    const url = endpoint.origin;
    const response = await fetch(`${url}/api/v1/greetings?limit=2`, {
      headers: { authorization: `Bearer ${key}` },
    });
    assert.equal(response.status, 200);
    const page = (await response.json()) as { data: unknown[]; hasMore: boolean };
    assert.equal(page.data.length, 2);
    assert.equal(page.hasMore, true);
    await client.connect(
      new StreamableHTTPClientTransport(endpoint, {
        requestInit: { headers: { authorization: `Bearer ${key}` } },
      }),
    );
    const { tools } = await client.listTools();
    assert.ok(tools.some(({ name }) => name === 'list_greetings'));
    const reply = await client.callTool({ name: 'list_greetings', arguments: { limit: 2 } });
    assert.equal(reply.isError ?? false, false);
    assert.deepEqual(reply.structuredContent, { object: 'list', data: page.data, hasMore: page.hasMore });
    const invalid = await client.callTool({ name: 'list_greetings', arguments: { limit: 0 } });
    assert.equal(invalid.isError, true);
    assert.match(JSON.stringify(invalid.content), /INVALID_INPUT/v);
    console.info('First run: HTTP and list_greetings returned the same two greetings.');
  } finally {
    await client.close();
    if (child.exitCode === null && child.signalCode === null) {
      process.kill(-child.pid);
    }
  }
};
