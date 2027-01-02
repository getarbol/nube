/**
 * `nube crons` against a stand-in for Cloudflare's API, which keeps the crons of each Worker: what a build
 * declares, what leaves the Worker with it, and every case in which nothing is changed.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  compareCrons,
  cronChangesText,
  cronsClient,
  pushCrons,
  readBuiltCrons,
} from '../../src/tooling/crons';

const EVERY_FIVE = '*/5 * * * *';
const DAILY = '0 8 * * *';
const WEEKLY = '0 8 * * MON';
const CREDENTIALS = { CLOUDFLARE_API_TOKEN: 'synthetic', CLOUDFLARE_ACCOUNT_ID: 'acme' };
const PRODUCTION = { buildContext: { isPreview: false, mode: 'production' } };

let root: string;
let registered: Record<string, string[]>;
let written: string[];
/** What Cloudflare answers instead, one a request, before it answers as it should. */
let failures: Response[];

const scheduled = (schedule: string) => ({ type: 'scheduled', schedule });

/** Writes what a build leaves for `cf deploy --prebuilt`. */
const build = (triggers: unknown, config: object = PRODUCTION): void => {
  const output = join(root, '.cloudflare/output/v1');
  mkdirSync(join(output, 'workers/default'), { recursive: true });
  writeFileSync(join(output, 'config.json'), JSON.stringify(config));
  writeFileSync(
    join(output, 'workers/default/worker.config.json'),
    JSON.stringify({ name: 'notebook', triggers }),
  );
};

/** Answers one request as Cloudflare does: a PUT replaces the whole list of one Worker. */
const answer = async (request: Request): Promise<Response> => {
  const failure = failures.shift();
  if (failure) {
    return failure;
  }
  expect(request.headers.get('authorization')).toBe('Bearer synthetic');
  const worker = /^\/client\/v4\/accounts\/acme\/workers\/scripts\/([^\/]+)\/schedules$/v.exec(
    new URL(request.url).pathname,
  )?.[1];
  if (!worker || !registered[worker]) {
    return Response.json({ success: false, errors: [{ code: 10_007 }] }, { status: 404 });
  }
  if (request.method === 'PUT') {
    const body = (await request.json()) as { cron: string }[];
    written.push(`${worker} ${JSON.stringify(body)}`);
    registered[worker] = body.map(({ cron }) => cron);
  }
  return Response.json({
    success: true,
    result: { schedules: registered[worker].map((cron) => ({ cron, created_on: '2026-11-06T00:00:00Z' })) },
  });
};

const readBuild = () => readBuiltCrons(root);

/** What `nube crons --push` does, and the changes it prints. */
const push = async (): Promise<string> => {
  const built = readBuiltCrons(root);
  const ask = cronsClient(built, CREDENTIALS);
  const text = cronChangesText(await compareCrons(ask, built));
  if (text) {
    await pushCrons(ask, built);
  }
  return text;
};

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'nube-crons-'));
  registered = { notebook: [EVERY_FIVE], laboratory: [EVERY_FIVE] };
  written = [];
  failures = [];
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => await answer(new Request(url, init)));
});
afterEach(() => {
  vi.unstubAllGlobals();
  rmSync(root, { recursive: true });
});

describe('nube crons', () => {
  it('only reads without --push', async () => {
    build([]);
    const built = readBuiltCrons(root);
    expect(await compareCrons(cronsClient(built, CREDENTIALS), built)).toEqual({
      adds: [],
      removes: [EVERY_FIVE],
    });
    expect(written).toEqual([]);
  });

  it('takes the last cron away, of this Worker alone, and then finds nothing to do', async () => {
    build([]);
    expect(await push()).toBe(`- cron ${EVERY_FIVE}`);
    expect(registered).toEqual({ notebook: [], laboratory: [EVERY_FIVE] });
    expect(await push()).toBe('');
    expect(written).toEqual(['notebook []']);
  });

  it('takes it away from a Worker that keeps other triggers', async () => {
    build([{ type: 'queue', name: 'notebook-reminders' }]);
    expect(await push()).toBe(`- cron ${EVERY_FIVE}`);
    expect(registered.notebook).toEqual([]);
  });

  it('writes nothing when the build declares the same, in any order and more than once', async () => {
    registered.notebook = [DAILY, EVERY_FIVE];
    build([scheduled(EVERY_FIVE), scheduled(DAILY), scheduled(EVERY_FIVE)]);
    expect(await push()).toBe('');
    expect(written).toEqual([]);
  });

  it('leaves one, several and a changed schedule as the build says', async () => {
    build([scheduled(DAILY)]);
    expect(await push()).toBe(`+ cron ${DAILY}\n- cron ${EVERY_FIVE}`);
    expect(registered.notebook).toEqual([DAILY]);
    build([scheduled(DAILY), scheduled(WEEKLY), { type: 'fetch', pattern: 'example.test/*' }]);
    expect(await push()).toBe(`+ cron ${WEEKLY}`);
    expect(registered.notebook).toEqual([DAILY, WEEKLY]);
  });
});

describe('a build whose crons are not known', () => {
  it('is refused when it is of a Preview, or does not say that it is not', () => {
    for (const config of [{ buildContext: { isPreview: true, mode: 'preview' } }, { buildContext: {} }, {}]) {
      build([], config);
      expect(readBuild).toThrow('Preview');
    }
  });

  it('is refused without a list of triggers it can read', () => {
    expect(readBuild).toThrow('Build the project first');
    for (const triggers of [
      undefined,
      null,
      {},
      ['0 8 * * *'],
      [{ type: 'scheduled' }],
      [{ type: 'scheduled', schedule: ' ' }],
      [{ type: 'timer', every: '5m' }],
    ]) {
      build(triggers);
      expect(readBuild).toThrow('no cron was changed');
    }
    writeFileSync(join(root, '.cloudflare/output/v1/config.json'), '{');
    expect(readBuild).toThrow('cannot be read');
    writeFileSync(join(root, '.cloudflare/output/v1/config.json'), '[]');
    expect(readBuild).toThrow('holds no JSON object');
  });
});

describe('an answer of Cloudflare that settles nothing', () => {
  beforeEach(() => {
    build([]);
  });

  it('says which permission the token lacks, to read and to change', async () => {
    failures = [Response.json({}, { status: 403 })];
    await expect(push()).rejects.toThrow('does not let CLOUDFLARE_API_TOKEN read the crons of notebook');
    const built = readBuiltCrons(root);
    failures = [Response.json({}, { status: 403 })];
    await expect(pushCrons(cronsClient(built, CREDENTIALS), built)).rejects.toThrow(
      'change the crons of notebook. It needs Workers Scripts: Edit',
    );
    expect(written).toEqual([]);
  });

  it('is an error, and changes nothing', async () => {
    failures = [Response.json({}, { status: 500 })];
    await expect(push()).rejects.toThrow('api.cloudflare.com answered 500.');
    for (const unreadable of [{ success: true }, { result: { schedules: [{}] } }]) {
      failures = [Response.json(unreadable)];
      await expect(push()).rejects.toThrow();
    }
    registered = {};
    await expect(push()).rejects.toThrow('api.cloudflare.com answered 404.');
    expect(written).toEqual([]);
  });

  it('is asked once more when Cloudflare is out of reach', async () => {
    failures = [Response.json({}, { status: 503 })];
    expect(await push()).toBe(`- cron ${EVERY_FIVE}`);
    expect(registered.notebook).toEqual([]);
  });

  it('is refused when it keeps a cron that the build does not have', async () => {
    const built = readBuiltCrons(root);
    failures = [Response.json({ result: { schedules: [{ cron: EVERY_FIVE }] } })];
    await expect(pushCrons(cronsClient(built, CREDENTIALS), built)).rejects.toThrow('with 1 crons, not 0');
  });
});

describe('the credentials', () => {
  it('are those of cf deploy, and of the account of the build', () => {
    build([], { ...PRODUCTION, settings: { accountId: 'acme' } });
    const built = readBuiltCrons(root);
    expect(() => cronsClient(built, {})).toThrow('Set CLOUDFLARE_API_TOKEN');
    expect(() => cronsClient(built, { CLOUDFLARE_API_TOKEN: 'synthetic' })).not.toThrow();
    expect(() => cronsClient(built, { ...CREDENTIALS, CLOUDFLARE_ACCOUNT_ID: 'other' })).toThrow(
      'not the account of the build',
    );
    build([]);
    expect(() => cronsClient(readBuiltCrons(root), { CLOUDFLARE_API_TOKEN: 'synthetic' })).toThrow(
      'CLOUDFLARE_ACCOUNT_ID',
    );
  });
});
