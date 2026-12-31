import { describe, expect, it, vi } from 'bun:test';
/**
 * Capture: every operation call and every refusal becomes one record the application's `send` receives, as
 * background work. A record states the route template rather than the requested path, the verified caller
 * once it is verified, a digest of the token rather than the token, and under `payloads: 'all'` the input and
 * output without what their schemas mark `secret: true`.
 */
import { createHash } from 'node:crypto';

import { t } from '../../src';
import { CaptureRecord } from '../../src/capture';
import { nube, registerOperation } from '../../src/core/application/builder';
import { defineErrors } from '../../src/core/errors/errors';
import { ok } from '../../src/core/errors/result';
import type { UsageEvent } from '../../src/core/execution/metering';
import { delay } from '../../src/core/internal/wait';
import type { CaptureConfig } from '../../src/core/observability/capture';
import type { BackgroundContext } from '../../src/core/observability/telemetry';
import { Value } from '../../src/core/schemas/typebox';
import { mcp } from '../../src/mcp';
import { createTestHandler } from '../../src/testing';
import { known, NoteId } from '../ids';

const ORIGIN = 'https://notes.example.test';
const NOTES_READ = 'notes:notes:read';
const WRITE = 'notes:notes:write';
/** The one token the test verifier knows, and the value no record may ever carry. */
const TOKEN = 'reader-token-0123456789';
const SECRET = 'correct-horse-battery-staple';

/** Background work, as a Worker's `waitUntil` keeps it, that a test can wait for. */
const backgroundWork = () => {
  const pending: Promise<unknown>[] = [];
  const background: BackgroundContext = { waitUntil: (promise) => pending.push(promise) };
  return { background, settled: () => Promise.all(pending) };
};

/** A `send` that keeps each record it is sent. */
const memorySink = () => {
  const records: CaptureRecord[] = [];
  const send = async (batch: CaptureRecord[]) => records.push(...batch);
  return { records, send };
};

/** A notes service whose calls are captured as `capture` says. */
const application = (capture: CaptureConfig<Record<string, string>>) => {
  const base = nube<Record<string, string>>({
    name: 'notes',
    namespace: 'notes',
    title: 'Notes',
    version: '3',
    origin: ORIGIN,
    tokens: { audience: `${ORIGIN}/mcp` },
    errors: defineErrors({}),
    capture,
  });
  const withGetNote = registerOperation(
    base,
    'getNote',
    {
      scope: NOTES_READ,
      title: 'Read a note',
      description: 'Read one note of the organization.',
      effect: 'read',
      input: t.Object({ noteId: NoteId.schema }, { additionalProperties: false }),
      output: t.Object({ noteId: NoteId.schema, title: t.String() }, { additionalProperties: false }),
      http: { method: 'GET', path: '/v1/notes/{noteId}' },
      mcp: { name: 'get_note', idempotent: true },
    },
    async (_context, { noteId }) => ok({ noteId, title: 'Groceries' }),
  );
  const withLockNote = registerOperation(
    withGetNote,
    'lockNote',
    {
      scope: WRITE,
      title: 'Lock a note',
      description: 'Lock a note with a passphrase.',
      effect: 'write',
      input: t.Object(
        { noteId: NoteId.schema, passphrase: t.String({ secret: true, minLength: 8 }) },
        { additionalProperties: false },
      ),
      output: t.Object(
        { noteId: NoteId.schema, recoveryCode: t.String({ secret: true }) },
        { additionalProperties: false },
      ),
      http: { method: 'POST', path: '/v1/notes/{noteId}/lock' },
    },
    async (_context, { noteId }) => ok({ noteId, recoveryCode: `recovery-${SECRET}` }),
  );
  return withLockNote.build();
};

/**
 * The handler of a captured application, whose verifier admits TOKEN with both scopes and the claims
 * `changes` give it.
 */
const captured = (
  config: Partial<CaptureConfig<Record<string, string>>> = {},
  changes: Record<string, unknown> = {},
) => {
  const { records, send } = memorySink();
  const dispatch = createTestHandler(application({ send, ...config }), {
    transports: [mcp()],
    verify: async (token) =>
      token === TOKEN
        ? {
            sub: 'user_1',
            client_id: 'client_app',
            org_id: 'org_1',
            scope: `${NOTES_READ} ${WRITE} notes:mcp:use`,
            ...changes,
          }
        : null,
  });
  return { handle: dispatch, records };
};

/** A request to the service, with TOKEN unless `token` is null. */
const request = (path: string, init: RequestInit = {}, token: string | null = TOKEN) => {
  const headers = new Headers(init.headers);
  if (token !== null) {
    headers.set('authorization', `Bearer ${token}`);
  }
  headers.set('user-agent', 'notes-tests/1.0');
  return new Request(`${ORIGIN}${path}`, { ...init, headers });
};

/** Whether a record is one the published schema admits. */
const valid = (record: CaptureRecord | undefined) => Value.Check(CaptureRecord, record);

describe('capture', () => {
  it('records a successful call once, by its route template and its verified caller', async () => {
    const { handle, records } = captured();
    const { background, settled } = backgroundWork();
    const response = await handle(request(`/v1/notes/${known.note(42)}`), {}, background);
    expect(response.status).toBe(200);
    await settled();
    expect(records).toHaveLength(1);
    const [record] = records;
    expect(valid(record)).toBe(true);
    expect(record).toMatchObject({
      service: 'notes',
      version: '3',
      operation: 'getNote',
      surface: 'http',
      outcome: 'success',
      errorCode: null,
      stage: 'execution',
      effect: 'read',
      scopes: [NOTES_READ],
      httpMethod: 'GET',
      httpPath: '/v1/notes/{noteId}',
      mcpTool: null,
      organizationId: 'org_1',
      actorId: 'user_1',
      actorKind: 'user',
      clientId: 'client_app',
      userAgent: 'notes-tests/1.0',
      requestId: response.headers.get('x-request-id'),
      // Metadata alone unless the application asks for payloads.
      input: null,
      output: null,
      failureData: null,
    });
    expect(record?.grantedScopes).toEqual(expect.arrayContaining([NOTES_READ, WRITE]));
  });

  it('carries a digest of the token, never the token', async () => {
    const { handle, records } = captured({ payloads: 'all' });
    const { background, settled } = backgroundWork();
    await handle(request(`/v1/notes/${known.note(42)}`), {}, background);
    await settled();
    const [record] = records;
    expect(record?.tokenSha256).toBe(createHash('sha256').update(TOKEN).digest('hex'));
    expect(JSON.stringify(record)).not.toContain(TOKEN);
  });

  it("removes what the input and output schemas mark secret under payloads: 'all'", async () => {
    const { handle, records } = captured({ payloads: 'all' });
    const { background, settled } = backgroundWork();
    const response = await handle(
      request(`/v1/notes/${known.note(42)}/lock`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ passphrase: SECRET }),
      }),
      {},
      background,
    );
    expect(response.status).toBe(200);
    // The caller receives its secret: only the record goes without it.
    expect(await response.json()).toMatchObject({ recoveryCode: `recovery-${SECRET}` });
    await settled();
    const [record] = records;
    expect(valid(record)).toBe(true);
    expect(record?.input).toStrictEqual({ noteId: known.note(42) });
    expect(record?.output).toStrictEqual({ noteId: known.note(42) });
    expect(record?.httpPath).toBe('/v1/notes/{noteId}/lock');
    expect(JSON.stringify(record)).not.toContain(SECRET);
  });

  it('records a refused input with its issues, never the refused values', async () => {
    const { handle, records } = captured({ payloads: 'all' });
    const { background, settled } = backgroundWork();
    const response = await handle(
      request(`/v1/notes/${known.note(42)}/lock`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ passphrase: 'short' }),
      }),
      {},
      background,
    );
    expect(response.status).toBe(400);
    await settled();
    const [record] = records;
    expect(valid(record)).toBe(true);
    expect(record).toMatchObject({
      outcome: 'failure',
      errorCode: 'INVALID_INPUT',
      stage: 'execution',
      input: null,
    });
    expect(record?.failureData).toMatchObject({ issues: [expect.objectContaining({ path: '/passphrase' })] });
    expect(JSON.stringify(record)).not.toContain('"short"');
  });

  it('records a refusal before authentication at the admission stage, with no caller', async () => {
    const { handle, records } = captured({ payloads: 'all' });
    const { background, settled } = backgroundWork();
    const response = await handle(request(`/v1/notes/${known.note(42)}`, {}, null), {}, background);
    expect(response.status).toBe(401);
    await settled();
    expect(records).toHaveLength(1);
    const [record] = records;
    expect(valid(record)).toBe(true);
    expect(record).toMatchObject({
      operation: 'getNote',
      outcome: 'failure',
      errorCode: 'UNAUTHORIZED',
      stage: 'admission',
      organizationId: null,
      actorId: null,
      actorKind: null,
      clientId: null,
      grantedScopes: null,
      tokenSha256: null,
      input: null,
      output: null,
    });
  });

  it('never states a token admission refused', async () => {
    const { handle, records } = captured();
    const { background, settled } = backgroundWork();
    const response = await handle(request(`/v1/notes/${known.note(42)}`, {}, 'forged-token'), {}, background);
    expect(response.status).toBe(401);
    await settled();
    const [record] = records;
    expect(record).toMatchObject({ stage: 'admission', tokenSha256: null, actorId: null });
    expect(JSON.stringify(record)).not.toContain('forged-token');
  });

  it('names no operation for an unknown path', async () => {
    const { handle, records } = captured();
    const { background, settled } = backgroundWork();
    expect((await handle(request('/v1/unknown'), {}, background)).status).toBe(404);
    await settled();
    const [record] = records;
    expect(valid(record)).toBe(true);
    expect(record).toMatchObject({
      operation: null,
      errorCode: 'NOT_FOUND',
      stage: 'admission',
      effect: null,
      httpMethod: null,
      httpPath: null,
      scopes: [],
    });
  });

  it('records an MCP tool call by its tool', async () => {
    const { handle, records } = captured();
    const { background, settled } = backgroundWork();
    const response = await handle(
      request('/mcp', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/call',
          params: { name: 'get_note', arguments: { noteId: known.note(42) } },
        }),
      }),
      {},
      background,
    );
    expect(response.status).toBe(200);
    await response.text();
    await settled();
    expect(records).toHaveLength(1);
    const [record] = records;
    expect(valid(record)).toBe(true);
    expect(record).toMatchObject({
      operation: 'getNote',
      surface: 'mcp',
      mcpTool: 'get_note',
      httpMethod: null,
      httpPath: null,
      outcome: 'success',
    });
  });

  it('names what the call is about with dimensions', async () => {
    const { handle, records } = captured({
      dimensions: ({ input, principal }) => ({
        noteId: (input as { noteId?: string } | undefined)?.noteId,
        organization: principal?.organizationId,
        empty: '',
      }),
    });
    const { background, settled } = backgroundWork();
    await handle(request(`/v1/notes/${known.note(42)}`), {}, background);
    await settled();
    expect(records[0]?.dimensions).toStrictEqual({ noteId: known.note(42), organization: 'org_1' });
  });

  it('says to dimensions what the caller presented, when who verified it said so', async () => {
    const dimensions: CaptureConfig<Record<string, string>>['dimensions'] = ({ authority }) => ({
      credential: authority?.credential ?? 'unsaid',
    });
    const stated = async (changes: Record<string, unknown>) => {
      const { handle, records } = captured({ dimensions }, changes);
      const { background, settled } = backgroundWork();
      await handle(request(`/v1/notes/${known.note(42)}`), {}, background);
      await settled();
      return records[0]?.dimensions?.credential;
    };
    expect(await stated({ sub: 'client_app' })).toBe('machine');
    expect(await stated({})).toBe('unsaid');
  });

  it('records nothing without background work, or while off', async () => {
    const inline = captured();
    expect((await inline.handle(request(`/v1/notes/${known.note(42)}`), {})).status).toBe(200);
    expect(inline.records).toHaveLength(0);
    for (const config of [{ enabled: false }, { enabled: () => false }]) {
      const off = captured(config);
      const { background, settled } = backgroundWork();
      expect((await off.handle(request(`/v1/notes/${known.note(42)}`), {}, background)).status).toBe(200);
      await settled();
      expect(off.records).toHaveLength(0);
    }
  });

  it('never changes the answer when send fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const quiet = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    try {
      const failing = captured({
        send: async () => {
          throw new Error('The stream refused the record.');
        },
      });
      const { background, settled } = backgroundWork();
      const response = await failing.handle(request(`/v1/notes/${known.note(42)}`), {}, background);
      expect(response.status).toBe(200);
      await settled();
      expect(quiet).toHaveBeenCalledWith(expect.stringContaining('nube.capture.delivery_failed'));
    } finally {
      quiet.mockRestore();
    }
  });
});

describe('capture usage', () => {
  it('carries the usage events the meter sends, with the same ids', async () => {
    const sent: UsageEvent<string>[] = [];
    const { records, send } = memorySink();
    const app = registerOperation(
      nube<Record<string, string>>({
        name: 'notes',
        namespace: 'notes',
        title: 'Notes',
        version: '3',
        origin: ORIGIN,
        tokens: { audience: `${ORIGIN}/mcp` },
        errors: defineErrors({}),
        capture: { send },
        meter: {
          features: ['note_reads', 'ai_tokens'],
          send: async (events) => {
            sent.push(...events);
          },
        },
      }),
      'getNote',
      {
        scope: NOTES_READ,
        title: 'Read a note',
        description: 'Read one note of the organization.',
        effect: 'read',
        input: t.Object({ noteId: NoteId.schema }, { additionalProperties: false }),
        output: t.Object({ noteId: NoteId.schema }, { additionalProperties: false }),
        http: { method: 'GET', path: '/v1/notes/{noteId}' },
        meter: 'note_reads',
      },
      async (context, { noteId }) => {
        context.usage.track('ai_tokens', { value: 640, properties: { model: 'small' } });
        return ok({ noteId });
      },
    ).build();
    const dispatch = createTestHandler(app, {
      verify: async (token) =>
        token === TOKEN
          ? { sub: 'user_1', client_id: 'client_app', org_id: 'org_1', scope: NOTES_READ }
          : null,
    });
    const { background, settled } = backgroundWork();
    expect((await dispatch(request(`/v1/notes/${known.note(42)}`), {}, background)).status).toBe(200);
    // The meter builds its events on a timer after the answer.
    await delay(5);
    await settled();
    const [record] = records;
    expect(valid(record)).toBe(true);
    expect(record?.usage).toEqual<unknown>([
      { id: sent[0]?.id, feature: 'note_reads', value: 1, properties: null },
      { id: sent[1]?.id, feature: 'ai_tokens', value: 640, properties: { model: 'small' } },
    ]);
  });

  it('is empty without a meter', async () => {
    const { handle, records } = captured();
    const { background, settled } = backgroundWork();
    await handle(request(`/v1/notes/${known.note(42)}`), {}, background);
    await settled();
    expect(records[0]?.usage).toEqual([]);
  });
});
