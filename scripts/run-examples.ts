/**
 * Runs the examples as `vp dev` does, in Cloudflare's own runtime, and follows one patient's test through
 * every piece: the API, the Durable Object, the Workflow, the payer's API, R2, the queue, the usage, the
 * cron, a skill and the traces. No account needed.
 */
import { strict as assert } from 'node:assert';
import { execFileSync, spawn } from 'node:child_process';
import { appendFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

import { signStandardWebhook } from '../packages/nube/dist/webhook/index.js';
import { callTool } from './check-app';

const CLINIC = { directory: resolve('examples/clinic'), port: 5311 };
const PAYER = { directory: resolve('examples/payer'), port: 5312 };
const EXPLORER = `http://localhost:${CLINIC.port}/cdn-cgi/local`;

/** The local value of an example's secret, written first when it has none. */
const ensureSecret = ({ directory }: typeof CLINIC, name: string, fallback: string): string => {
  const file = join(directory, '.dev.vars');
  const text = existsSync(file) ? readFileSync(file, 'utf-8') : '';
  const stated = new RegExp(`^${name}=(.+)$`, 'mv').exec(text)?.[1];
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

const serve = ({ directory, port }: typeof CLINIC) => {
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

const labSecret = ensureSecret(
  CLINIC,
  'LAB_RESULTS_SECRET',
  `whsec_${new TextEncoder().encode('a local secret of 32 characters!').toBase64()}`,
);
const clinicKey = ensureSecret(CLINIC, 'CLINIC_API_KEY', 'clinic_a-key-for-this-machine');
// Both sides of one key: the clinic sends what the payer expects.
ensureSecret(CLINIC, 'PAYER_API_KEY', ensureSecret(PAYER, 'PAYER_API_KEY', 'payer_a-key-for-this-machine'));
const servers = [serve(PAYER), serve(CLINIC)];
try {
  for (const { port } of [PAYER, CLINIC]) {
    await eventually(
      `port ${port}`,
      async () => (await fetch(`http://localhost:${port}/health`)).ok || undefined,
    );
  }
  const call = async (path: string, init: RequestInit = {}) =>
    await fetch(`http://localhost:${CLINIC.port}${path}`, {
      ...init,
      headers: { authorization: `Bearer ${clinicKey}`, 'content-type': 'application/json', ...init.headers },
    });
  const create = async (path: string, body: object): Promise<string> => {
    const created = await call(path, { method: 'POST', body: JSON.stringify(body) });
    const { id } = (await created.json()) as { id: string };
    assert.equal(created.status, 201);
    return id;
  };
  const readStatus = async (id: string) =>
    ((await (await call(`/api/v1/service-requests/${id}`)).json()) as { status: string }).status;

  const requestTest = async (documentNumber: string) => {
    const patientId = await create('/api/v1/patients', {
      document: { documentType: 'CC', documentNumber },
      given: ['Ana', 'María'],
      family: ['Rojas', 'Díaz'],
      birthDate: '1990-04-02',
    });
    return await create('/api/v1/service-requests', { patientId, code: '2339-0', name: 'Glucose' });
  };
  const id = await requestTest('1020304050');
  // It prepares the project for production beside the server, which goes on as it was.
  execFileSync('bun', ['x', 'nube', 'check'], { cwd: CLINIC.directory, stdio: 'pipe' });
  assert.equal((await call(`/api/v1/service-requests/${id}/report`)).status, 409);

  // Somebody the payer does not know: it said so over HTTP, and the request ends there.
  const uncovered = await requestTest('99999999');
  await eventually(
    'the payer to refuse',
    async () => (await readStatus(uncovered)) === 'revoked' || undefined,
  );

  const payload = JSON.stringify({ serviceRequestId: id, value: '95', unit: 'mg/dL' });
  const signature = await signStandardWebhook({ id: 'msg_1', payload, secret: labSecret });
  const sendResult = async (headers?: Record<string, string>) =>
    (await call('/hooks/lab-results', { method: 'POST', body: payload, ...(headers ? { headers } : {}) }))
      .status;
  assert.equal(await sendResult(), 401);
  assert.equal(await sendResult(signature), 204);
  await eventually(
    'the request to complete',
    async () => (await readStatus(id)) === 'completed' || undefined,
  );
  const report = await eventually('the report', async () => {
    const answer = await call(`/api/v1/service-requests/${id}/report`);
    return answer.ok ? await answer.text() : undefined;
  });
  assert.match(report, /Result 95 mg\/dL\nCovered by EPS Ejemplo/v);

  // Both requests were metered: the queue took them to meter.ts, and meter.ts to the clinic's own ledger.
  await eventually('the usage', async () => {
    const { labRequests } = (await (await call('/api/v1/usage')).json()) as { labRequests: number };
    return labRequests >= 2 || undefined;
  });
  // The terminal says it too, as `vp dev` does for whoever checks a meter by hand.
  await eventually(
    'the lines of the usage',
    async () => /send usage +lab_requests \d/v.test(servers[1]?.output.join('') ?? '') || undefined,
  );

  const scheduled = await fetch(`${EXPLORER}/explorer/api/local/scheduled?worker=clinic`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ cron: '0 7 * * *' }),
  });
  assert.equal(((await scheduled.json()) as { result: { outcome: string } }).result.outcome, 'ok');
  const summary = (await (await call('/api/v1/summary')).json()) as { completed: number };
  assert.ok(summary.completed >= 1);

  const askAgent = async (name: string, input: Record<string, string>) =>
    await callTool(`http://localhost:${CLINIC.port}`, clinicKey, name, input);
  assert.match(await askAgent('get_lab_request', { serviceRequestId: id }), /completed/v);

  // One encounter goes out as Colombia's RDA. The other lacks a day of birth, and anybody can ask so before.
  const getSummary = async (number: number, path = '') =>
    await call(`/api/v1/encounters/encounter-01jgfjjz00e00800000000000${number}/summary${path}`);
  const written = await getSummary(1);
  assert.equal(written.status, 200);
  assert.equal(((await written.json()) as { resourceType: string }).resourceType, 'Bundle');
  const incomplete = await getSummary(2);
  assert.equal(incomplete.status, 409);
  assert.match(await incomplete.text(), /RECORD_INCOMPLETE.*\/patient\/birthDate/v);
  assert.equal((await getSummary(3)).status, 404);
  assert.deepEqual(await (await getSummary(1, '/issues')).json(), { issues: [] });
  assert.match(
    await askAgent('check_encounter_summary', { encounterId: 'encounter-01jgfjjz00e008000000000002' }),
    /birthDate/v,
  );

  // A search and its next page, then a range of days, as a person writes them in an address.
  type Page = {
    object: string;
    url: string;
    data: { id: string }[];
    nextPage?: string | null;
    totalCount?: number;
  };
  const readRequests = async (path: string) =>
    (await (await call(`/api/v1/service-requests${path}`)).json()) as Page;
  const query = encodeURIComponent("status:'completed,revoked' AND authoredOn>='2026-01-01'");
  const first = await readRequests(`/search?query=${query}&limit=1&expand[]=totalCount`);
  assert.equal(first.url, '/api/v1/service-requests/search');
  assert.ok((first.totalCount ?? 0) >= 2);
  const second = await readRequests(`/search?query=${query}&limit=1&page=${first.nextPage}`);
  assert.notEqual(second.data[0]?.id, first.data[0]?.id);
  assert.ok((await readRequests('?authoredOn[gte]=2026-01-01')).data.some((request) => request.id === id));
  assert.deepEqual((await readRequests('?authoredOn[lt]=2026-01-01')).data, []);
  assert.match(await askAgent('search_lab_requests', { query: "status:'completed'" }), /search_result/v);

  // A skill put in the bucket while the Worker runs is served beside the one of the code.
  const folder = mkdtempSync(join(tmpdir(), 'nube-skill-'));
  const skill = join(folder, 'SKILL.md');
  writeFileSync(
    skill,
    '---\nname: cancel-lab-test\ndescription: Cancel a test.\n---\n\nAsk who asked for it.\n',
  );
  const bucket = ['--bucket-name', 'clinic-skills', '--local', '--persist-to', '.cloudflare/state'];
  execFileSync(
    'bun',
    ['x', 'cf', 'r2', 'objects', 'put', 'cancel-lab-test/SKILL.md', ...bucket, '--file', skill],
    { cwd: CLINIC.directory, stdio: 'pipe' },
  );
  rmSync(folder, { recursive: true });
  assert.match(await askAgent('read_skill', { name: 'cancel-lab-test' }), /Ask who asked for it/v);
  assert.match(await askAgent('read_skill', { name: 'request-lab-test' }), /the payer is told of it/v);

  // Every piece shows up in the traces under its own name.
  const expected = [
    'POST /api/v1/service-requests',
    'workflow process-lab-request',
    'step ask the payer',
    'queue clinic-notifications',
    'cron nightly-summary',
    'queue usage',
    'send usage',
    'tools/call get_lab_request',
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
  console.info(`Followed ${id} through every piece of examples/clinic and examples/payer.`);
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
