/**
 * Runs the examples as `vp dev` does, in Cloudflare's own runtime, and follows one order through every piece: the
 * API, the Durable Object, the Workflow, the other Worker, R2, the queue, the cron, a skill and the traces. No account
 * needed.
 */
import { strict as assert } from 'node:assert';
import { execFileSync, spawn } from 'node:child_process';
import { appendFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

import { signStandardWebhook } from '../packages/nube/dist/webhook/index.js';

const ORDERS = { directory: resolve('examples/orders'), port: 5311 };
const SHIPPING = { directory: resolve('examples/shipping'), port: 5312 };
const EXPLORER = `http://localhost:${ORDERS.port}/cdn-cgi/local`;

/** The local value of a secret, written first when the example has none. */
const secretOf = (name: string, fallback: string): string => {
  const file = join(ORDERS.directory, '.dev.vars');
  const text = existsSync(file) ? readFileSync(file, 'utf-8') : '';
  const stated = new RegExp(`^${name}=(.+)$`, 'm').exec(text)?.[1];
  if (!stated) {
    appendFileSync(file, `${name}=${fallback}\n`, { mode: 0o600 });
  }
  return stated ?? fallback;
};

/** Tries again until `attempt` answers something, for work that goes on after its request. */
const eventually = async <T>(what: string, attempt: () => Promise<T | undefined>): Promise<T> => {
  for (let tries = 0; tries < 60 && servers.every(({ server }) => server.exitCode === null); tries += 1) {
    const answer = await attempt().catch(() => undefined);
    if (answer !== undefined) {
      return answer;
    }
    await delay(500);
  }
  throw new Error(`Gave up waiting for ${what}.`);
};

const serve = ({ directory, port }: typeof ORDERS) => {
  const server = spawn('vp', ['dev', '--port', String(port), '--strictPort'], {
    cwd: directory,
    detached: true,
  });
  const output: string[] = [];
  for (const stream of [server.stdout, server.stderr]) {
    stream.on('data', (text) => output.push(String(text)));
  }
  return { server, output };
};

const paymentsSecret = secretOf('PAYMENTS_SECRET', `whsec_${btoa('a local secret of 32 characters!')}`);
const servers = [serve(SHIPPING), serve(ORDERS)];
try {
  for (const { port } of [SHIPPING, ORDERS]) {
    await eventually(
      `port ${port}`,
      async () => (await fetch(`http://localhost:${port}/health`)).ok || undefined
    );
  }
  const authorization = `Bearer ${secretOf('DEVELOPMENT_TOKEN', '')}`;
  const call = async (path: string, init: RequestInit = {}) =>
    await fetch(`http://localhost:${ORDERS.port}${path}`, {
      ...init,
      headers: { authorization, 'content-type': 'application/json', ...init.headers },
    });

  const placed = await call('/api/v1/orders', {
    method: 'POST',
    body: JSON.stringify({ sku: 'coffee-250g', quantity: 3 }),
  });
  assert.equal(placed.status, 201);
  const { id } = (await placed.json()) as { id: string };
  // It prepares the project for production beside the server, which goes on admitting the development token.
  execFileSync('bun', ['x', 'nube', 'check'], { cwd: ORDERS.directory, stdio: 'pipe' });
  assert.equal((await call(`/api/v1/orders/${id}/receipt`)).status, 409);

  const payload = JSON.stringify({ orderId: id, reference: 'pay_1' });
  const signature = await signStandardWebhook({ id: 'msg_1', payload, secret: paymentsSecret });
  assert.equal((await call('/hooks/payments', { method: 'POST', body: payload })).status, 401);
  assert.equal(
    (await call('/hooks/payments', { method: 'POST', body: payload, headers: signature })).status,
    204
  );

  await eventually('the order to ship', async () => {
    const order = (await (await call(`/api/v1/orders/${id}`)).json()) as { status: string };
    return order.status === 'shipped' || undefined;
  });
  // The courier's price comes from the shipping Worker, over its entrypoint.
  assert.match(await (await call(`/api/v1/orders/${id}/receipt`)).text(), /Shipping 800 cents\nPaid pay_1/);

  const scheduled = await fetch(`${EXPLORER}/explorer/api/local/scheduled?worker=orders`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ cron: '0 7 * * *' }),
  });
  assert.equal(((await scheduled.json()) as { result: { outcome: string } }).result.outcome, 'ok');
  const summary = (await (await call('/api/v1/summary')).json()) as { shipped: number };
  assert.ok(summary.shipped >= 1);

  const callTool = async (name: string, input: Record<string, string>): Promise<string> => {
    const answer = await call('/mcp', {
      method: 'POST',
      headers: { accept: 'application/json, text/event-stream' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: { name, arguments: input },
      }),
    });
    return await answer.text();
  };
  assert.match(await callTool('get_order', { orderId: id }), /shipped/);

  // A skill put in the bucket while the Worker runs is served beside the one of the code.
  const folder = mkdtempSync(join(tmpdir(), 'nube-skill-'));
  const skill = join(folder, 'SKILL.md');
  writeFileSync(skill, '---\nname: refund-order\ndescription: Refund an order.\n---\n\nAsk why first.\n');
  const bucket = ['--bucket-name', 'orders-skills', '--local', '--persist-to', '.cloudflare/state'];
  execFileSync(
    'bun',
    ['x', 'cf', 'r2', 'objects', 'put', 'refund-order/SKILL.md', ...bucket, '--file', skill],
    {
      cwd: ORDERS.directory,
      stdio: 'pipe',
    }
  );
  rmSync(folder, { recursive: true });
  assert.match(await callTool('read_skill', { name: 'refund-order' }), /Ask why first/);
  assert.match(await callTool('read_skill', { name: 'place-order' }), /reserves stock/);

  // Every piece shows up in the traces under its own name.
  const expected = [
    'POST /api/v1/orders',
    'workflow fulfil-order',
    'step book the carrier',
    'queue orders-notifications',
    'cron nightly-summary',
    'tools/call get_order',
  ];
  await eventually(`the spans ${expected.join(', ')}`, async () => {
    const traces = await fetch(`${EXPLORER}/explorer/api/local/observability/query`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ sql: 'SELECT DISTINCT name FROM spans' }),
    });
    const text = await traces.text();
    return expected.every((name) => text.includes(name)) || undefined;
  });
  console.info(`Followed ${id} through every piece of examples/orders and examples/shipping.`);
} catch (error) {
  console.error(servers.map(({ output }) => output.join('')).join('\n---\n'));
  throw error;
} finally {
  for (const { server } of servers) {
    // Its group, so the runtime it started stops too.
    if (server.pid !== undefined && server.exitCode === null) {
      process.kill(-server.pid);
    }
  }
}
