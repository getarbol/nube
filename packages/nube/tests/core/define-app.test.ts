/**
 * What `.build()` refuses: every rule an application and each operation keep, each a TypeError whose message
 * names the rule. One valid notes service is changed one field at a time.
 */
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';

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
    NOTE_LOCKED: { status: 409, message: 'The note is locked.' },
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

/** Builds the service with one operation named `name`. */
const build = (app: Record<string, unknown> = {}, op: Record<string, unknown> = {}, name = 'listNotes') =>
  registerOperation(
    nube(configuration(app)),
    name as never,
    readNotes(op),
    async () => ok({ count: 0 }) as never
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
        mcp: { guides: [{ name: 'start', title: 'Start', text: 'Read me.' }] },
      },
      {
        requires: ['sync'],
        meter: { feature: 'notes.read', value: () => 1, check: true },
        conditionalScopes: ['platform:audit:read'],
        task: { ttlMs: 60_000 },
        mcp: { name: 'list_notes' },
        errors: ['NOTE_LOCKED'],
      }
    );
    expect(Object.keys(built.operations)).toContain('getOperationTask');
  });

  it.each([
    [{ namespace: 'X' }, /scope namespace is required/],
    [{ name: 'N' }, /application name is a lowercase kebab-case/],
    [{ icon: 'ftp://icons.example.test/a.svg' }, /application icon is a path/],
    [{ icon: '/favicon.svg#x' }, /application icon is a path/],
    [{ externalScopes: ['bad'] }, /externalScopes lists each well-formed scope once/],
    [{ maxBodyBytes: 0 }, /application body limit/],
    [{ maxOutputBytes: 17 * 1024 * 1024 }, /application output limit/],
    [{ origin: 'http://notes.example.test' }, /must use HTTPS/],
    [{ origin: `${ORIGIN}/` }, /bare origin/],
    [{ telemetry: { enabled: false } }, /Telemetry takes traceId/],
    [{ telemetry: { traceId: 'x' } }, /Telemetry takes traceId/],
    [{ capture: { send: 1 } }, /Capture takes enabled/],
    [{ capture: { send, payloads: 'some' } }, /Capture takes enabled/],
    [{ capture: { send, dimensions: {} } }, /Capture takes enabled/],
    [{ meter: { send, extra: 1 } }, /Meter takes send/],
    [{ meter: { features: [] } }, /Meter takes send/],
    [{ meter: { send, features: ['1bad'] } }, /Meter takes send/],
    [{ meter: { send, onCheckError: 'retry' } }, /Meter takes send/],
    [{ meter: { send, enabled: 'on' } }, /Meter takes send/],
    [{ meter: { send, queue: { binding: '', name: 'usage' } } }, /Meter takes send/],
    [{ meter: { send, queue: { binding: 'USAGE' } } }, /Meter takes send/],
    [
      { tokens: { audience: `${ORIGIN}/mcp`, resources: { '/v1': { audience: ORIGIN } } } },
      /tokens.resources requires tokens.resourceMetadataUrl/,
    ],
    [{ features: { SYNC: 'sync' } }, /features takes the object defineFeatures returns/],
    [{ mcp: { guides: [{ name: 'Start', title: 'S', text: 'x' }] } }, /Guides require unique safe names/],
    [
      { mcp: { skills: [{ name: 'triage', description: 'Two\nlines', text: 'x' }] } },
      /Skills require unique Agent Skills names/,
    ],
    [
      { mcp: { guides: [{ name: 'openapi-json', title: 'S', text: 'x' }] } },
      /MCP resource name openapi-json is taken/,
    ],
    [{ mcp: { skillTool: 'skills' } }, /A skill tool requires skills/],
  ])('refuses the application option %j', (app, message) => {
    expect(() => build(app)).toThrow(message);
  });

  it.each([
    [{ scopes: ['notes:notes:read'] }, /"scopes" is not an operation field/],
    [{ scopeMatch: 'some' }, /scopeMatch must be any or all/],
    [{ actorKinds: [] }, /actorKinds must explicitly name/],
    [{ actorKinds: ['robot'] }, /actorKinds must explicitly name/],
    [
      { events: t.Object({ step: t.String() }, { additionalProperties: false }), http: undefined },
      /events is the schema of one event/,
    ],
    [{ scope: 'other:notes:read' }, /every scope is "notes:<resource>:<action>"/],
    [{ input: t.Object({}) }, /input and output are strict objects/],
    [
      {
        output: t.Object(
          { tags: t.Record(t.String({ pattern: '^[a-z]+$' }), t.String()) },
          { additionalProperties: false }
        ),
      },
      /a record whose keys follow a pattern/,
    ],
    [{ task: { ttlMs: 0 } }, /task is true or \{ ttlMs \}/],
    [{ task: { ttlMs: 1000, extra: 1 } }, /task is true or \{ ttlMs \}/],
    [
      { task: true, output: t.Object({ key: t.String({ secret: true }) }, { additionalProperties: false }) },
      /its output marks nothing secret/,
    ],
    [{ openapi: 'yes' }, /openapi is true to publish the route/],
    [{ openapi: true, http: undefined, mcp: { name: 'list_notes' } }, /openapi publishes an HTTP route/],
    [
      { http: { method: 'POST', path: '/v1/notes', body: 'text' }, effect: 'write' },
      /unsupported HTTP binary contract/,
    ],
    [
      { http: { method: 'POST', path: '/v1/notes', body: 'bytes' }, effect: 'write', mcp: { name: 'x_y' } },
      /HTTP-only and never tasks/,
    ],
    [{ maxOutputBytes: 0 }, /invalid output byte limit/],
    [{ http: { method: 'GET', path: '/v1/notes', successStatus: 204 } }, /invalid success status/],
    [{ http: { method: 'GET', path: '/v1/notes', headers: { name: 'x-name' } } }, /byte operation headers/],
    [{ maxBodyBytes: 1024 }, /operation body limit is a positive integer up to 16 MiB, on a non-GET route/],
    [{ effect: 'write' }, /mutations cannot use GET/],
    [{ conditionalScopes: [] }, /conditional scopes require unique namespaced declarations/],
    [
      { conditionalScopes: ['notes:notes:read'] },
      /conditional scopes require unique namespaced declarations/,
    ],
    [{ mcp: { name: 'ListNotes' } }, /"ListNotes" is not a tool name every host takes/],
    [{ errors: ['NOPE'] }, /NOPE is not an error of errors\.ts/],
    [{ errors: ['NOTE_LOCKED', 'NOTE_LOCKED'] }, /errors lists each code once/],
    [
      { output: t.Object({}, { additionalProperties: false, $id: 'noteList' }) },
      /the schema name "noteList" is not PascalCase/,
    ],
    [{ requires: [] }, /requires names a feature/],
    [{ requires: ['sync'] }, /the application declares no features/],
  ])('refuses the operation field %j', (op, message) => {
    expect(() => build({}, op)).toThrow(message);
  });

  it.each([
    [{}, { meter: 'bad feature!' }, /meter is a feature's name/],
    [{ meter }, { meter: { feature: 'notes.read', value: 1 } }, /meter is a feature's name/],
    [{ meter }, { meter: { feature: 'notes.read', check: 'yes' } }, /meter is a feature's name/],
    [{ meter }, { meter: { feature: 'notes.read', extra: true } }, /meter is a feature's name/],
    [{}, { meter: 'notes.read' }, /declare it in meter.ts with defineMeter/],
    [{ meter }, { meter: 'notes.write' }, /meter feature notes.write is not one meter.ts lists/],
    [
      { meter: { send } },
      { meter: { feature: 'notes.read', check: true } },
      /meter.check asks the meter's check/,
    ],
    [{ features }, { requires: ['calendar'] }, /requires "calendar", which features.ts does not declare/],
  ])('refuses %j with the operation field %j', (app, op, message) => {
    expect(() => build(app, op)).toThrow(message);
  });

  it.each([['ListNotes'], ['fetch'], ['then']])('refuses the operation name %s', (name) => {
    expect(() => build({}, {}, name)).toThrow(/use a camelCase name of up to 100 characters/);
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
    expect(() => build(broken)).toThrow('Application origin must use HTTPS.');
    vi.unstubAllGlobals();
    expect(() => build(broken)).toThrow('Application origin must use HTTPS.');
  });
});
