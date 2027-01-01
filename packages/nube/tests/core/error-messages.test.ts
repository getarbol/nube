/**
 * The message of an unexpected error in the log of a deployed Worker: withheld, unless the project says
 * `errorMessages: 'logged'`, and then without what opens a door. Every person and credential here is
 * invented.
 */
import { afterEach, describe, expect, it, vi } from 'bun:test';

import { reportUnexpected } from '../../src';
import { projectOptions } from '../../src/config/options';
import type { NubeOptions } from '../../src/config/options';
import { withoutCredentials } from '../../src/core/observability/redaction';
import { observeThrough } from '../../src/core/observability/telemetry';

const ROOT = import.meta.dirname;
const STATED: NubeOptions = {
  name: 'notes',
  origin: 'https://notes.example.test',
  compatibilityDate: '2026-12-01',
};

/** What a Worker logs of an error, and what its span keeps, by whether it shows messages. */
const reported = (error: unknown, showsMessages?: boolean) => {
  const spans: string[] = [];
  const errors: string[] = [];
  const lines: string[] = [];
  observeThrough({
    development: false,
    ...(showsMessages === undefined ? {} : { showsMessages }),
    enterSpan: (_name, work) => work(),
    annotateSpan: () => {},
    recordException: ({ message }) => {
      spans.push(message);
    },
  });
  vi.spyOn(console, 'error').mockImplementation(({ message }: Error) => {
    errors.push(message);
  });
  vi.spyOn(console, 'warn').mockImplementation((line: string) => {
    lines.push(line);
  });
  reportUnexpected(error, 'queue');
  return { spans, errors, lines };
};

afterEach(() => {
  vi.restoreAllMocks();
  observeThrough(undefined);
});

describe('the message of an unexpected error', () => {
  const lost = new Error('no record of Ana Prueba', {
    cause: new RangeError('row 7 of document 1000000001, password=hunter2'),
  });

  it('is withheld by default', () => {
    for (const shows of [undefined, false]) {
      const { spans, errors, lines } = reported(lost, shows);
      expect(errors).toEqual(['Unexpected in queue. Its message is withheld, since it may hold data.']);
      expect([...spans, ...lines].join(',')).not.toMatch(/Ana|1000000001/v);
    }
  });

  it('is logged with its causes when the project says so, without credentials, and only there', () => {
    const { spans, errors, lines } = reported(lost, true);
    expect(errors).toEqual([
      'Unexpected in queue. no record of Ana Prueba | caused by RangeError: row 7 of document 1000000001, password=[hidden]',
    ]);
    // A span may be exported to another service, and a line is indexed by field.
    expect([...spans, ...lines].join(',')).not.toMatch(/Ana|1000000001/v);
  });

  it('survives what is no error, and a cause that leads back to it', () => {
    expect(reported('no bed for Ana', true).errors).toEqual(['Unexpected in queue. no bed for Ana']);
    vi.restoreAllMocks();
    const loop = new Error('loop');
    loop.cause = loop;
    expect(reported(loop, true).errors).toEqual(['Unexpected in queue. loop']);
  });
});

describe('withoutCredentials', () => {
  const JWT = 'eyJhbGciOiJub25lIn0.eyJzdWIiOiJ1c2VyXzEifQ.c2lnbmF0dXJl';
  it.each([
    ['password=hunter2&page=2', 'password=[hidden]&page=2'],
    [String.raw`{"client_secret":"a\"b c","page":2}`, '{"client_secret":[hidden],"page":2}'],
    [String.raw`body {\"apiKey\":\"abc 123\",\"page\":2}`, String.raw`body {\"apiKey\":[hidden],\"page\":2}`],
    ["the password is 'hunter2'", 'the password is [hidden]'],
    ['contraseña: hunter2', 'contraseña: [hidden]'],
    ['Cookie: a=1; b=2\nnext', 'Cookie: [hidden]\nnext'],
    ['authorization: Basic dXNlcjpwYXNz', 'authorization: [hidden]'],
    ['sent Bearer abc.def', 'sent Bearer [hidden]'],
    ['x-signature=abc, page 2', 'x-signature=[hidden], page 2'],
    [`refused ${JWT}`, 'refused [hidden]'],
    ['postgres://notes:hunter2@db.example.test/notes', 'postgres://[hidden]@db.example.test/notes'],
    ['key sk_test_0123456789 refused', 'key [hidden] refused'],
    [`digest ${'a1'.repeat(20)}`, 'digest [hidden]'],
    ['-----BEGIN PRIVATE KEY-----\nabc\n-----END PRIVATE KEY----- end', '[hidden] end'],
    [
      'Failed query: insert into users values ($1)\nparams: ana,hunter2',
      'Failed query: insert into users values ($1)\nparams: [hidden]',
    ],
  ])('hides the credential of %s', (message, expected) => {
    expect(withoutCredentials(message)).toBe(expected);
  });

  it('keeps what helps to find the cause', () => {
    for (const message of [
      'duplicate key value violates unique constraint "notes_owner_key"',
      'Unexpected token < in JSON at position 0',
      'the token is expired',
      'no note 0b6c1f9e-3d2a-4c8b-9f1e-2a7d5c4b3e10 in org_1234567890abcdef',
      'https://api.example.test/v1/patients/12345/encounters/67890 answered 502',
    ]) {
      expect(withoutCredentials(message)).toBe(message);
    }
  });

  it('logs 2,000 characters at most, and reads a long one quickly', () => {
    const startedAt = performance.now();
    expect(withoutCredentials('a1-'.repeat(100_000)).length).toBeLessThanOrEqual(2000);
    expect(withoutCredentials('token '.repeat(50_000))).toHaveLength(2000);
    expect(performance.now() - startedAt).toBeLessThan(1000);
  });
});

describe('errorMessages in nube.config.ts', () => {
  const shows = (stated: Partial<NubeOptions>, environment = 'production') =>
    projectOptions(ROOT, { ...STATED, ...stated }, 'production', environment).worker.showsMessages === true;

  it('is off unless stated, and each environment may state its own', () => {
    expect(shows({})).toBe(false);
    expect(shows({ errorMessages: 'logged' })).toBe(true);
    const staging = { environments: { staging: { errorMessages: 'logged' as const } } };
    expect([shows(staging), shows(staging, 'staging')]).toEqual([false, true]);
    expect(() => shows({ errorMessages: 'all' as never })).toThrow("takes 'withheld' or 'logged'");
  });

  it('is refused when the logs also leave Cloudflare', () => {
    const elsewhere: Partial<NubeOptions>[] = [
      { observability: { logs: { destinations: ['acme'] } } },
      { logpush: true },
      { tailConsumers: [{ worker: 'acme' }] },
      { experimental: { streamingTailConsumers: [{ worker: 'acme' }] } },
    ];
    for (const stated of elsewhere) {
      expect(() => shows({ ...stated, errorMessages: 'logged' })).toThrow('sends them elsewhere');
      expect(shows(stated)).toBe(false);
    }
  });
});
