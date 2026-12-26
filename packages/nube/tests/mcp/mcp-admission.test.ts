/**
 * The MCP transport's admission: a caller needs a verified token with the transport's scope, `tools/list`
 * shows only the tools its scopes and actor kind admit, and `tools/call` runs the operation through the shared
 * execution path, so a refused input is a tool error and a tool the caller cannot see is refused like one
 * that does not exist. Requests use the JSON-RPC wire format over Streamable HTTP, statelessly.
 */
import { describe, expect, it, vi } from 'vite-plus/test';

import { err, ok, t } from '../../src';
import type { CaptureRecord } from '../../src/capture';
import { nube, registerOperation } from '../../src/core/application/builder';
import { defineErrors } from '../../src/core/errors/errors';
import type { BackgroundContext } from '../../src/core/observability/telemetry';
import { mcp } from '../../src/mcp';
import { createTestHandler } from '../../src/testing';
import { known, NoteId } from '../ids';

const ORIGIN = 'https://notes.example.test';
const USE = 'notes:mcp:use';
const NOTES_READ = 'notes:notes:read';
const DELETE = 'notes:notes:delete';
const AUDIT = 'notes:audit:read';

/** The claims each synthetic token stands for: a token whose subject is its client is a service. */
const tokens: Record<string, Record<string, unknown>> = {
  'reader-token': { sub: 'user_1', client_id: 'client_app', org_id: 'org_1', scope: `${USE} ${NOTES_READ}` },
  'service-token': {
    sub: 'client_sync',
    client_id: 'client_sync',
    org_id: 'org_1',
    scope: `${USE} ${NOTES_READ}`,
  },
  'auditor-token': {
    sub: 'user_2',
    client_id: 'client_app',
    org_id: 'org_1',
    scope: `${USE} ${NOTES_READ} ${AUDIT}`,
  },
  'without-mcp-token': { sub: 'user_1', client_id: 'client_app', org_id: 'org_1', scope: NOTES_READ },
};

/** How often the handlers whose runs the tests count ran, and with what input. */
const runs = {
  listNotes: vi.fn(),
  deleteNote: vi.fn(),
};

/** The errors the notes service answers besides the standard ones. */
const errors = defineErrors({
  NOTE_NOT_FOUND: { status: 404, message: 'The note does not exist.' },
});

/**
 * A notes service with a tool for readers, one for deleters, one for services alone, one for machines' tokens alone, an
 * internal one for auditors and an HTTP-only route.
 */
const application = () => {
  const NoteList = t.Object(
    { organization: t.String(), actor: t.String(), surface: t.String(), limit: t.Integer() },
    { additionalProperties: false }
  );
  const base = nube<Record<string, string>>({
    name: 'notes',
    namespace: 'notes',
    title: 'Notes',
    version: '7',
    origin: ORIGIN,
    tokens: { audience: `${ORIGIN}/mcp` },
    errors,
    capture: { send: async (batch) => records.push(...batch) },
  });
  const withListNotes = registerOperation(
    base,
    'listNotes',
    {
      scope: NOTES_READ,
      title: 'List notes',
      description: 'List the notes of the organization.',
      effect: 'read',
      input: t.Object(
        {
          limit: t.Integer({ minimum: 1, maximum: 50 }),
          organizationId: t.Optional(t.String()),
        },
        { additionalProperties: false }
      ),
      output: NoteList,
      mcp: { name: 'list_notes', idempotent: true, openWorld: false },
    },
    async ({ principal, authority }, input) => {
      runs.listNotes(input);
      return ok({
        organization: principal.organizationId,
        actor: principal.actorId,
        surface: authority?.surface ?? 'none',
        limit: input.limit,
      });
    }
  );
  const withDeleteNote = registerOperation(
    withListNotes,
    'deleteNote',
    {
      scope: DELETE,
      title: 'Delete a note',
      description: 'Delete one note.',
      effect: 'delete',
      input: t.Object({ noteId: NoteId.schema }, { additionalProperties: false }),
      output: t.Object({ deleted: t.Boolean() }, { additionalProperties: false }),
      mcp: { name: 'delete_note', idempotent: true },
    },
    async () => {
      runs.deleteNote();
      return ok({ deleted: true });
    }
  );
  const withGetNote = registerOperation(
    withDeleteNote,
    'getNote',
    {
      scope: NOTES_READ,
      title: 'Read a note',
      description: 'Read one note.',
      effect: 'read',
      errors: ['NOTE_NOT_FOUND'],
      input: t.Object({ noteId: NoteId.schema }, { additionalProperties: false }),
      output: t.Object({ noteId: NoteId.schema }, { additionalProperties: false }),
      mcp: { name: 'get_note', idempotent: true },
    },
    async () => err(errors.NOTE_NOT_FOUND.create())
  );
  const withSyncDirectory = registerOperation(
    withGetNote,
    'syncDirectory',
    {
      scope: NOTES_READ,
      actorKinds: ['service'],
      title: 'Sync the directory',
      description: 'Sync the directory of authors; for services only.',
      effect: 'write',
      input: t.Object({}, { additionalProperties: false }),
      output: t.Object({ synced: t.Boolean() }, { additionalProperties: false }),
      mcp: { name: 'sync_directory', idempotent: false },
    },
    async () => ok({ synced: true })
  );
  const withImportNotes = registerOperation(
    withSyncDirectory,
    'importNotes',
    {
      scope: NOTES_READ,
      credentials: ['machine'],
      title: 'Import notes',
      description: 'Import the notes of another system, which calls with its own token.',
      effect: 'write',
      input: t.Object({}, { additionalProperties: false }),
      output: t.Object({ imported: t.Boolean() }, { additionalProperties: false }),
      mcp: { name: 'import_notes', idempotent: false },
    },
    async () => ok({ imported: true })
  );
  const withAuditNotes = registerOperation(
    withImportNotes,
    'auditNotes',
    {
      scope: AUDIT,
      title: 'Audit notes',
      description: "Audit the organization's notes; for staff.",
      effect: 'read',
      input: t.Object({}, { additionalProperties: false }),
      output: t.Object({ audited: t.Boolean() }, { additionalProperties: false }),
      mcp: { name: 'audit_notes', idempotent: true },
    },
    async () => ok({ audited: true })
  );
  const withExportNotes = registerOperation(
    withAuditNotes,
    'exportNotes',
    {
      scope: NOTES_READ,
      title: 'Export notes',
      description: 'Export the notes as JSON; HTTP only.',
      effect: 'read',
      input: t.Object({}, { additionalProperties: false }),
      output: t.Object({ exported: t.Boolean() }, { additionalProperties: false }),
      http: { method: 'GET', path: '/v1/notes/export' },
    },
    async () => ok({ exported: true })
  );
  return withExportNotes.build();
};

/** The capture records of the last requests, which state the refusals a caller is not told about. */
let records: CaptureRecord[] = [];

/** The service with the MCP transport, as `scope` configures it. */
const handler = (scope?: false) =>
  createTestHandler(application(), {
    transports: [mcp(scope === undefined ? {} : { scope })],
    verify: async (token) => tokens[token] ?? null,
  });

/** One JSON-RPC message as a POST to `/mcp`, with `token` unless it is null. */
const rpc = (method: string, params: Record<string, unknown>, token: string | null = 'reader-token') =>
  new Request(`${ORIGIN}/mcp`, {
    method: 'POST',
    headers: {
      ...(token === null ? {} : { authorization: `Bearer ${token}` }),
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  });

/** The JSON-RPC answer of a response, whether the server wrote it as JSON or as a Server-Sent Event. */
const answer = async (
  response: Response
): Promise<{ result?: Record<string, unknown>; error?: { code: number; message: string } }> => {
  const text = await response.text();
  if (!response.headers.get('content-type')?.includes('text/event-stream')) {
    return JSON.parse(text);
  }
  const eventLine = text
    .split('\n')
    .filter((line) => line.startsWith('data:'))
    .map((line) => line.slice('data:'.length).trim());
  return JSON.parse(eventLine.at(-1) ?? 'null');
};

/** Sends one message as `token` and answers its JSON-RPC answer, with the capture records it produced. */
const send = async (
  method: string,
  params: Record<string, unknown>,
  token = 'reader-token',
  scope?: false
) => {
  records = [];
  const pending: Promise<unknown>[] = [];
  const background: BackgroundContext = { waitUntil: (promise) => pending.push(promise) };
  const response = await handler(scope)(rpc(method, params, token), {}, background);
  expect(response.status).toBe(200);
  const message = await answer(response);
  await Promise.all(pending);
  return message;
};

/** The tools a `tools/list` result lists; none when it is no result. */
const listed = (listing: Record<string, unknown> | undefined): Record<string, unknown>[] =>
  (listing?.tools ?? []) as Record<string, unknown>[];

/** The names of the tools `token` lists. */
const toolNames = async (token: string): Promise<string[]> => {
  const { result } = await send('tools/list', {}, token);
  return listed(result)
    .map(({ name }) => String(name))
    .toSorted();
};

/** A tool call's result, as a tool result carries it. */
type ToolResult = {
  isError?: boolean;
  content: { type: string; text: string }[];
  structuredContent?: unknown;
};

describe('MCP admission', () => {
  it('challenges a request without a token at the MCP resource', async () => {
    const response = await handler()(rpc('tools/list', {}, null), {});
    expect(response.status).toBe(401);
    expect(response.headers.get('www-authenticate')).toBe(
      `Bearer resource_metadata="${ORIGIN}/.well-known/oauth-protected-resource", scope="notes:mcp:use"`
    );
    const forged = await handler()(rpc('tools/list', {}, 'forged-token'), {});
    expect(forged.status).toBe(401);
  });

  it("refuses a token without the transport's scope, naming that scope", async () => {
    const response = await handler()(rpc('tools/list', {}, 'without-mcp-token'), {});
    expect(response.status).toBe(403);
    const challenge = response.headers.get('www-authenticate') ?? '';
    expect(challenge).toContain('error="insufficient_scope"');
    expect(challenge).toContain(`scope="${USE}"`);
  });

  it('admits a token without a transport scope when the transport asks for none', async () => {
    const { result } = await send('tools/list', {}, 'without-mcp-token', false);
    expect(listed(result).map(({ name }) => name)).toContain('list_notes');
  });

  it('initializes as the application names itself', async () => {
    const { result } = await send('initialize', {
      protocolVersion: '2025-06-18',
      capabilities: {},
      clientInfo: { name: 'notes-tests', version: '1.0.0' },
    });
    expect(result?.serverInfo).toMatchObject({ name: 'notes', title: 'Notes', version: '7' });
    expect(result?.capabilities).toMatchObject({ tools: {} });
  });

  it("lists only the tools the caller's scopes, actor kind and credential admit", async () => {
    // Neither the tool that needs another scope, the service's, the machine's, the staff's nor the HTTP-only route.
    expect(await toolNames('reader-token')).toStrictEqual(['get_note', 'list_notes']);
    expect(await toolNames('service-token')).toStrictEqual([
      'get_note',
      'import_notes',
      'list_notes',
      'sync_directory',
    ]);
    // Internal is not authorization: a token with the scope lists the tool.
    expect(await toolNames('auditor-token')).toStrictEqual(['audit_notes', 'get_note', 'list_notes']);
  });

  it("describes a tool by its operation's schemas and effect", async () => {
    const { result } = await send('tools/list', {});
    const tool = listed(result).find(({ name }) => name === 'list_notes');
    expect(tool).toMatchObject({
      title: 'List notes',
      description: 'List the notes of the organization.',
      inputSchema: { type: 'object', additionalProperties: false, required: ['limit'] },
      outputSchema: { type: 'object' },
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    });
  });

  it('runs a call as the verified caller and answers its structured content', async () => {
    runs.listNotes.mockClear();
    const { result } = await send('tools/call', {
      name: 'list_notes',
      arguments: { limit: 5, organizationId: 'org_2' },
    });
    const tool = result as ToolResult;
    expect(tool.isError).toBeUndefined();
    // The organization is the token's, whatever the arguments name.
    expect(tool.structuredContent).toStrictEqual({
      organization: 'org_1',
      actor: 'user_1',
      surface: 'mcp',
      limit: 5,
    });
    expect(JSON.parse(tool.content[0]?.text ?? 'null')).toStrictEqual(tool.structuredContent);
    expect(runs.listNotes).toHaveBeenCalledOnce();
    expect(records).toMatchObject([{ operation: 'listNotes', surface: 'mcp', outcome: 'success' }]);
  });

  it('answers a refused input as a tool error, without running the operation', async () => {
    runs.listNotes.mockClear();
    for (const input of [{ limit: 500 }, {}, { limit: 5, extra: true }]) {
      const { result, error } = await send('tools/call', { name: 'list_notes', arguments: input });
      expect(error).toBeUndefined();
      const tool = result as ToolResult;
      expect(tool.isError).toBe(true);
      expect(JSON.parse(tool.content[0]?.text ?? 'null')).toMatchObject({ code: 'INVALID_INPUT' });
    }
    expect(runs.listNotes).not.toHaveBeenCalled();
  });

  it("answers an operation's failure as a tool error with its code", async () => {
    const { result } = await send('tools/call', { name: 'get_note', arguments: { noteId: known.note(9) } });
    const tool = result as ToolResult;
    expect(tool.isError).toBe(true);
    expect(JSON.parse(tool.content[0]?.text ?? 'null')).toMatchObject({ code: 'NOTE_NOT_FOUND' });
  });

  it('refuses a tool the caller cannot see as it refuses one that does not exist', async () => {
    runs.deleteNote.mockClear();
    const hidden = await send('tools/call', { name: 'delete_note', arguments: { noteId: known.note(1) } });
    const hiddenRecords = records;
    const missing = await send('tools/call', { name: 'shred_everything', arguments: {} });
    expect(hidden.result).toBeUndefined();
    expect(hidden.error?.code).toBe(-32_602);
    // The caller cannot tell a tool it may not call from one that does not exist.
    expect(hidden.error).toStrictEqual(missing.error);
    expect(runs.deleteNote).not.toHaveBeenCalled();
    // The record names the refused operation; the unknown tool names none.
    expect(hiddenRecords).toMatchObject([
      { operation: 'deleteNote', errorCode: 'FORBIDDEN', stage: 'admission' },
    ]);
    expect(records).toMatchObject([{ operation: null, errorCode: 'NOT_FOUND', stage: 'admission' }]);
  });

  it('refuses a service-only tool to a person', async () => {
    const { error } = await send('tools/call', { name: 'sync_directory', arguments: {} });
    expect(error?.code).toBe(-32_602);
    const { result } = await send('tools/call', { name: 'sync_directory', arguments: {} }, 'service-token');
    expect((result as ToolResult).structuredContent).toStrictEqual({ synced: true });
  });

  it('refuses a tool that takes another credential as one that does not exist, and says why in the log', async () => {
    const lines: unknown[] = [];
    const log = vi.spyOn(console, 'warn').mockImplementation((line: string) => {
      lines.push(JSON.parse(line));
    });
    const hidden = await send('tools/call', { name: 'import_notes', arguments: {} });
    const missing = await send('tools/call', { name: 'shred_everything', arguments: {} });
    log.mockRestore();
    expect(hidden.error).toStrictEqual(missing.error);
    expect(lines).toMatchObject([
      { operation: 'importNotes', errorCode: 'FORBIDDEN', reason: 'credential' },
      { operation: null, errorCode: 'NOT_FOUND' },
    ]);
    const { result } = await send('tools/call', { name: 'import_notes', arguments: {} }, 'service-token');
    expect((result as ToolResult).structuredContent).toStrictEqual({ imported: true });
  });

  it('never serves an HTTP-only operation as a tool', async () => {
    const { error } = await send('tools/call', { name: 'exportNotes', arguments: {} });
    expect(error?.code).toBe(-32_602);
  });
});
