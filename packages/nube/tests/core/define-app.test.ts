/**
 * What `.build()` refuses of an application: every rule its options keep, each a TypeError that says what to
 * write. One valid notes service is changed one option at a time. `operation-rules.test.ts` holds the rules
 * of one operation.
 */
import { afterEach, describe, expect, it, vi } from 'bun:test';

import { t } from '../../src';
import { nube, registerOperation } from '../../src/core/application/builder';
import type { ApplicationConfiguration } from '../../src/core/application/builder';
import { defineErrors } from '../../src/core/errors/errors';
import { ok } from '../../src/core/errors/result';
import { defineFeatures } from '../../src/core/execution/features';

const ORIGIN = 'https://notes.example.test';
const send = async () => {};

/** The service's configuration, changed by `patch`. */
const configuration = (patch: Record<string, unknown> = {}) => {
  const errors = defineErrors({
    NOTE_LOCKED: 409,
  });
  const base = {
    name: 'notes',
    namespace: 'notes',
    title: 'Notes',
    version: '1',
    origin: ORIGIN,
    tokens: { audience: `${ORIGIN}/mcp` },
    errors,
  };
  return { ...base, ...patch } as unknown as ApplicationConfiguration<unknown>;
};

/** A valid read operation, changed by `patch`. */
const readNotes = (patch: Record<string, unknown> = {}) => {
  const definition = {
    scope: 'notes:notes:read',
    title: 'List notes',
    description: 'List the notes.',
    effect: 'read',
    input: t.Object({}, { additionalProperties: false }),
    output: t.Object({ count: t.Integer() }, { additionalProperties: false }),
    http: { method: 'GET', path: '/v1/notes' },
    ...patch,
  };
  return definition as never;
};

/** Builds the service with one operation. */
const build = (app: Record<string, unknown> = {}, op: Record<string, unknown> = {}) =>
  registerOperation(
    nube(configuration(app)),
    'listNotes' as never,
    readNotes(op),
    async () => ok({ count: 0 }) as never,
  ).build();

const features = defineFeatures({ features: { SYNC: 'sync' }, resolve: () => ['sync'] });
const meter = { send, features: ['notes.read'], check: async () => true };

describe('defineApp', () => {
  it('accepts a service that keeps every rule, with its options', () => {
    const built = build(
      {
        features,
        meter,
        capture: { send, payloads: 'none', enabled: true },
        icon: '/favicon.svg',
        externalScopes: ['platform:audit:read'],
        maxBodyBytes: 1024,
        mcp: {
          guides: [{ name: 'start', title: 'Start', text: 'Read me.' }],
          authorizationServer: 'https://mcp.example.test',
        },
      },
      {
        requires: ['sync'],
        meter: { feature: 'notes.read', value: () => 1, check: true },
        conditionalScopes: ['platform:audit:read'],
        task: { ttlMs: 60_000 },
        mcp: { name: 'list_notes' },
        errors: ['NOTE_LOCKED'],
      },
    );
    expect(Object.keys(built.operations)).toContain('getOperationTask');
  });

  it.each([
    [
      { name: 'N' },
      "name takes the service's name, 2 to 64 lowercase letters, digits and hyphens, such as notes-api.",
    ],
    [
      { namespace: 'X' },
      "namespace takes what the service's scopes start with, 2 to 64 lowercase letters, digits and hyphens, such as notes.",
    ],
    [
      { icon: 'ftp://icons.example.test/a.svg' },
      'icon takes a path on the origin, such as /favicon.svg, or an HTTPS URL.',
    ],
    [{ icon: '/favicon.svg#x' }, 'icon takes a path on the origin, such as /favicon.svg, or an HTTPS URL.'],
    [
      { externalScopes: ['bad'] },
      "externalScopes takes a list of other services' scopes, each once, such as ['directory:members:read'].",
    ],
    [{ maxBodyBytes: 0 }, 'maxBodyBytes takes a whole number of bytes, up to 16 MiB.'],
    [{ maxOutputBytes: 17 * 1024 * 1024 }, 'maxOutputBytes takes a whole number of bytes, up to 16 MiB.'],
  ])('refuses %j of nube.config.ts', (app, sentence) => {
    expect(() => build(app)).toThrow(new TypeError(`nube.config.ts: ${sentence}`));
  });

  it.each([undefined, 'notes.example.test', 'http://notes.example.test', `${ORIGIN}/`, `${ORIGIN}/api`])(
    'refuses the origin %j',
    (origin) => {
      expect(() => build({ origin })).toThrow(
        new TypeError(
          'nube.config.ts: origin takes the HTTPS address the service answers at, with no path or trailing slash, such as https://notes.example.com.',
        ),
      );
    },
  );

  it.each([
    [{ telemetry: { enabled: false } }, /Telemetry takes traceId/v],
    [{ telemetry: { traceId: 'x' } }, /Telemetry takes traceId/v],
    [{ capture: { send: 1 } }, /Capture takes enabled/v],
    [{ capture: { send, payloads: 'some' } }, /Capture takes enabled/v],
    [{ capture: { send, dimensions: {} } }, /Capture takes enabled/v],
    [{ meter: { send, extra: 1 } }, /Meter takes send/v],
    [{ meter: { features: [] } }, /Meter takes send/v],
    [{ meter: { send, features: ['1bad'] } }, /Meter takes send/v],
    [{ meter: { send, onCheckError: 'retry' } }, /Meter takes send/v],
    [{ meter: { send, enabled: 'on' } }, /Meter takes send/v],
    [{ meter: { send, queue: { binding: '', name: 'usage' } } }, /Meter takes send/v],
    [{ meter: { send, queue: { binding: 'USAGE' } } }, /Meter takes send/v],
    [
      { tokens: { audience: `${ORIGIN}/mcp`, resources: { '/v1': { audience: ORIGIN } } } },
      /tokens.resources requires tokens.resourceMetadataUrl/v,
    ],
    [{ features: { SYNC: 'sync' } }, /features takes the object defineFeatures returns/v],
    [{ mcp: { guides: [{ name: 'Start', title: 'S', text: 'x' }] } }, /Guides require unique safe names/v],
    [
      { mcp: { skills: [{ name: 'triage', description: 'Two\nlines', text: 'x' }] } },
      /Skills require unique Agent Skills names/v,
    ],
    [
      { mcp: { guides: [{ name: 'openapi-json', title: 'S', text: 'x' }] } },
      /MCP resource name openapi-json is taken/v,
    ],
    [{ mcp: { skillTool: 'skills' } }, /A skill tool requires skills/v],
    [{ mcp: { authorizationServer: 'mcp.example.test' } }, /authorizationServer takes the HTTPS address/v],
    [{ mcp: { authorizationServer: 'https://mcp.example.test?a=1' } }, /takes the HTTPS address/v],
    [
      {
        mcp: { authorizationServer: 'https://mcp.example.test' },
        tokens: { audience: `${ORIGIN}/mcp`, resourceMetadataUrl: null, resources: {} },
      },
      /authorizationServer goes unread beside resources/v,
    ],
  ])('refuses the application option %j', (app, message) => {
    expect(() => build(app)).toThrow(message);
  });
});

describe('defineApp in the bundle of a build', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('leaves out the checks the build already made, and only those of that bundle', () => {
    const broken = { origin: 'http://notes.example.test' };
    vi.stubGlobal('NUBE_APPLICATION_CHECKED', true);
    expect(Object.keys(build(broken).operations)).toStrictEqual(['listNotes']);
    vi.stubGlobal('NUBE_APPLICATION_CHECKED', false);
    expect(() => build(broken)).toThrow('nube.config.ts: origin takes the HTTPS address');
    vi.unstubAllGlobals();
    expect(() => build(broken)).toThrow('nube.config.ts: origin takes the HTTPS address');
  });
});
