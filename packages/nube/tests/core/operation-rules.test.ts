/**
 * What `.build()` refuses of one operation, and the sentence it says: each names the operation and the field,
 * and what to write. One valid route and one valid tool of a notes service are changed one field at a time,
 * as their files would.
 */
import { describe, expect, it } from 'bun:test';

import { Attachment, defineHandler, defineTool, List, nube, t } from '../../src';
import { bindRoute, bindTool } from '../../src/bind';
import type { ApplicationConfiguration } from '../../src/core/application/builder';
import { defineErrors } from '../../src/core/errors/errors';
import { defineFeatures } from '../../src/core/execution/features';
import { definePolicy } from '../../src/core/execution/policy';
import type { HttpMethod } from '../../src/core/http/names';
import { Patient, Resource } from '../../src/fhir';
import { AmbulatoryRDA, EmergencyRDA, PatientRDA } from '../../src/fhir/guides/colombia';
import { NoteId } from '../ids';

type Fields = Record<string, unknown>;

const ORIGIN = 'https://notes.example.test';
const Note = t.Object({ noteId: NoteId.schema }, { $id: 'Note' });
const features = defineFeatures({ features: { SYNC: 'sync', EXPORT: 'export' }, resolve: () => ['sync'] });
const meter = { send: async () => {}, features: ['notes.read'], check: async () => true };
const policy = definePolicy({
  resources: { project: ['edit'] },
  provider: { evaluate: async () => true },
} as never);

/** The service, changed by `app`. */
const service = (app: Fields = {}) =>
  nube({
    name: 'notes',
    namespace: 'notes',
    title: 'Notes',
    version: '1',
    origin: ORIGIN,
    tokens: { audience: `${ORIGIN}/mcp` },
    errors: defineErrors({ NOTE_LOCKED: 409 }),
    ...app,
  } as unknown as ApplicationConfiguration<unknown>);

/** The service with one route, its contract changed by `patch`. */
const buildRoute = (
  patch: Fields = {},
  { method = 'GET', path = '/v1/notes', app = {} }: { method?: HttpMethod; path?: string; app?: Fields } = {},
) => {
  const base = service(app);
  const route = defineHandler({
    description: 'List the notes.',
    output: { count: t.Integer() },
    handler: () => ({ count: 0 }),
    ...patch,
  } as never);
  return base.mount(bindRoute(base, route as never, { method, path, name: 'listNotes' })).build();
};
const buildPost = (patch: Fields = {}, app: Fields = {}) => buildRoute(patch, { method: 'POST', app });

/** The service with one tool, its contract changed by `patch`. */
const buildTool = (patch: Fields = {}, app: Fields = {}, file = 'list-notes') => {
  const base = service(app);
  const tool = defineTool({
    description: 'List the notes.',
    effect: 'read',
    output: { count: t.Integer() },
    handler: () => ({ count: 0 }),
    ...patch,
  } as never);
  return base.mount(bindTool(base, tool as never, file)).build();
};

/** The refusal of the operation `listNotes` that says exactly this. */
const refusal = (sentence: string) => new TypeError(`Operation "listNotes": ${sentence}`);

describe('the fields of an operation', () => {
  it.each<[Fields, string]>([
    [{ title: ' ' }, "title takes a short name for people, such as 'List notes'."],
    [{ group: 5 }, "group takes the name of its tag in OpenAPI, such as 'Notes'."],
    [{ effect: 'reads' }, "effect takes 'read', 'write' or 'delete'."],
    [{ actorKinds: [] }, "actorKinds takes a list with 'user', 'service' or both."],
    [{ actorKinds: ['person'] }, "actorKinds takes a list with 'user', 'service' or both."],
    ...[[], ['password'], ['session', 'session'], 'session'].map((credentials): [Fields, string] => [
      { credentials },
      "credentials takes a list of what a caller may present, each once: 'session', 'consent', 'machine' or 'api_key'.",
    ]),
    [
      { errors: 'NOTE_LOCKED' },
      "errors takes a list of codes of errors.ts, each once, such as ['NOTE_LOCKED'].",
    ],
    [
      { http: { sucessStatus: 201 } },
      'http does not take sucessStatus. It takes body, headers, response, successStatus.',
    ],
    [{ http: { successStatus: 204 } }, 'http.successStatus takes 200, 201 or 202.'],
    [{ http: { body: 'text' } }, "http.body takes 'bytes', or nothing for a JSON body."],
    [{ openapi: 'yes' }, 'openapi takes true, to publish the route, or false.'],
    [
      { task: { ttlMs: 0 } },
      'task takes true, or { ttlMs } with a whole number of milliseconds, up to a day.',
    ],
    [
      { task: { ttl: 1000 } },
      'task takes true, or { ttlMs } with a whole number of milliseconds, up to a day.',
    ],
    [{ maxOutputBytes: -1 }, 'maxOutputBytes takes a whole number of bytes, up to 16 MiB.'],
    [
      { requires: [] },
      'requires takes a feature, such as Feature.CALENDAR_SYNC, or a list of different ones, all of which must be enabled.',
    ],
    [
      { conditionalScopes: [] },
      'conditionalScopes takes a list of the scopes its handler checks itself, each once, such as [Scope.NOTES_MANAGE].',
    ],
    [{ invalidates: 'notes' }, "invalidates takes a list of groups of the web client, such as ['notes']."],
    [
      { access: { action: 'edit', resource: 'project' } },
      "access.id takes the input field that identifies the resource, such as 'projectId'.",
    ],
    [{ undescribedFields: false }, 'undescribedFields takes true, or nothing.'],
    [{ mcp: 5 }, "mcp.name takes the tool's name, as in mcp: 'get_note' or mcp: { name: 'get_note' }."],
    [
      { mcp: { name: 'list_notes', idempotnt: true } },
      'mcp does not take idempotnt. It takes name, idempotent, openWorld, unless.',
    ],
    [{ mcp: { name: 'list_notes', idempotent: 'yes' } }, 'mcp.idempotent takes true or false.'],
  ])('refuses %j', (patch, sentence) => {
    expect(() => buildRoute(patch)).toThrow(refusal(sentence));
  });

  it('names every wrong field at once', () => {
    expect(() => buildRoute({ title: '', openapi: 'yes', http: { successStatus: 299 } })).toThrow(
      refusal(
        "title takes a short name for people, such as 'List notes'; http.successStatus takes 200, 201 or 202; openapi takes true, to publish the route, or false.",
      ),
    );
  });

  it('asks a tool for its effect, which hosts show before they run it', () => {
    expect(() => buildTool({ effect: undefined })).toThrow(
      refusal("effect takes 'read', 'write' or 'delete'."),
    );
    expect(() => buildTool({ idempotent: 'yes' })).toThrow(refusal('mcp.idempotent takes true or false.'));
  });

  it('takes a list that holds nothing where nothing is a choice', () => {
    const { listNotes } = buildPost({ errors: [], invalidates: [], openapi: false, mcp: false }).operations;
    expect(listNotes).toMatchObject({ errors: [], invalidates: [], openapi: false });
    expect(listNotes).not.toHaveProperty('mcp');
  });
});

describe('the name of an operation', () => {
  it.each(['get notes', 'ListNotes', '1note', 'n'.repeat(101)])('refuses %j', (operationId) => {
    expect(() => buildRoute({ operationId })).toThrow(
      `Operation "${operationId}": the name of an operation is camelCase, up to 100 letters and digits, such as operationId: 'listNotes'.`,
    );
  });

  // https://developers.openai.com/api/docs/mcp asks a server for two tools, search and fetch (read on 2026-12-25).
  it.each(['search', 'fetch', 'then', 'queue', 'constructor'])('takes %j', (file) => {
    const built = buildTool({ output: { count: t.Integer() } }, {}, file);
    expect(Object.keys(built.operations)).toStrictEqual([file]);
  });
});

describe('the scopes of an operation', () => {
  const listed =
    'permissions takes a list of scopes, each once, such as [Scope.NOTES_READ], or false when a verified token is enough. A scope auth.ts does not name is undefined.';

  it.each<[Fields, string]>([
    [{ permissions: undefined }, listed],
    [{ permissions: true }, listed],
    [{ permissions: 'notes:notes:read' }, listed],
    [{ permissions: [] }, listed],
    [{ permissions: [undefined] }, listed],
    [{ permissions: ['notes:notes:read', 'notes:notes:read'] }, listed],
    [
      { permissions: ['notes:notes:read'], scopeMatch: 'any' },
      "scopeMatch takes 'any' or 'all', when permissions lists several scopes.",
    ],
    [
      { permissions: ['notes:notes:read', 'notes:notes:write'], scopeMatch: 'some' },
      "scopeMatch takes 'any' or 'all', when permissions lists several scopes.",
    ],
    [
      { permissions: ['other:notes:read'] },
      '"other:notes:read" is no scope of this service. Write "notes:<resource>:<action>", or list another service\'s in externalScopes of nube.config.ts.',
    ],
    [
      { conditionalScopes: ['notes:notes:read'] },
      'conditionalScopes lists "notes:notes:read", which permissions already requires. Keep one of them.',
    ],
  ])('refuses %j', (patch, sentence) => {
    expect(() => buildRoute(patch)).toThrow(refusal(sentence));
    expect(() => buildTool({ permissions: ['notes:notes:read'], ...patch })).toThrow(refusal(sentence));
  });

  it("takes another service's scope that nube.config.ts lists", () => {
    const patch = { permissions: ['directory:members:read'] };
    const built = buildRoute(patch, { app: { externalScopes: ['directory:members:read'] } });
    expect(built.operations.listNotes.scope).toBe('directory:members:read');
  });

  it('asks for permissions when the path names no resource', () => {
    expect(() => buildRoute({}, { path: '/v1/{noteId}' })).toThrow(
      refusal('its path names no resource to take a scope from, so its contract states permissions.'),
    );
  });
});

describe('the schemas of an operation', () => {
  it('answers any resource of FHIR, which names the type that declares its fields', () => {
    expect(() => buildRoute({ output: Resource })).not.toThrow();
    expect(() => buildRoute({ input: Resource })).toThrow('its input');
  });

  it.each<[Fields, string]>([
    [
      { output: t.Array(Note) },
      'its output is a list. Give it a field, such as { notes: t.Array(Note) }, or answer a page of it, List(Note).',
    ],
    [
      { output: t.Object({}, { additionalProperties: true }) },
      'its output admits fields it does not declare. Give them one of their own, such as { labels: t.Record(t.String(), t.String()) }.',
    ],
    [
      { output: t.String() },
      'its output is no object. Give the value a field, such as { title: t.String() }.',
    ],
    [{ output: t.Any() }, 'its output is no object. Give the value a field, such as { title: t.String() }.'],
    [
      { output: t.Intersect([Note, t.Object({ title: t.String() })]) },
      'its output is an intersection. Write one object with the fields of each, { ...Note.properties, ...Audit.properties }.',
    ],
    [
      { output: t.Union([t.Union([Note, t.Object({ title: t.String() })]), t.Object({ body: t.String() })]) },
      'its output is a union that holds another. List every object in one t.Union.',
    ],
    [
      { output: t.Union([Note, t.Null()]) },
      'its output is no object. Give the value a field, such as { title: t.String() }.',
    ],
    [{ events: t.Array(Note) }, 'its events is a list. Give it a field, such as { notes: t.Array(Note) }.'],
    [
      { output: t.Object({ noteId: NoteId.schema }, { $id: 'note' }) },
      'the schema name "note" is not PascalCase. A $id names the schema\'s type in OpenAPI and every SDK: name it as a type, such as { $id: "Note" }, "NoteList" or "CreateNote".',
    ],
  ])('refuses %j', (patch, sentence) => {
    expect(() => buildPost(patch)).toThrow(refusal(sentence));
  });

  it('refuses a union as the input a query string carries, and takes it in a JSON body', () => {
    const input = t.Union([t.Object({ noteId: NoteId.schema }), t.Object({ title: t.String() })]);
    expect(() => buildRoute({ input })).toThrow(
      refusal(
        'its input is a union, and a query string carries the fields of one object. Write one, with t.Optional around the fields that vary.',
      ),
    );
    expect(() => buildPost({ input })).not.toThrow();
  });

  it('takes the forms a contract is written in: fields, an object, a map, a list of a resource and a file', () => {
    expect(() => buildRoute({ output: { note: Note } })).not.toThrow();
    expect(() => buildRoute({ output: Note })).not.toThrow();
    expect(() => buildRoute({ output: t.Record(t.String(), Note) })).not.toThrow();
    expect(() => buildRoute({ output: List(Note) })).not.toThrow();
    expect(() => buildRoute({ output: Attachment })).not.toThrow();
    expect(() => buildRoute({ output: Attachment, http: { response: 'attachment' } })).not.toThrow();
  });

  it('refuses a guide where a value does not say which one it is', () => {
    const sentence = (place: string) =>
      refusal(
        `${place} holds a guide, such as AmbulatoryRDA, in a union or a map, where a value does not say which guide writes it. Give each guide a field or a route of its own, or answer Bundle and write it yourself: Value.Encode(AmbulatoryRDA, visit).`,
      );
    const either = t.Union([AmbulatoryRDA, EmergencyRDA]);
    expect(() => buildRoute({ output: either })).toThrow(sentence('output'));
    expect(() => buildRoute({ output: { summary: either } })).toThrow(sentence('output.summary'));
    expect(() => buildRoute({ output: { patients: t.Record(t.String(), PatientRDA) } })).toThrow(
      sentence('output.patients'),
    );
    const output = { patient: t.Optional(PatientRDA), visits: t.Array(AmbulatoryRDA), other: Patient };
    expect(() => buildRoute({ output })).not.toThrow();
  });

  it('refuses every object that several places say whole, and asks for their names', () => {
    const address = (options = {}) =>
      t.Object({ line: t.String(), city: t.String(), state: t.String(), country: t.String() }, options);
    const person = () => t.Object({ name: t.String(), age: t.String(), role: t.String(), team: t.String() });
    const output = {
      home: address(),
      offices: t.Array(address({ description: 'Where they work.' })),
      author: person(),
      editor: person(),
      reviewer: person(),
      approver: person(),
    };
    expect(() => buildRoute({ output })).toThrow(
      [
        "Declare it once, with its name: Type.Object({ … }, { $id: 'Patient' }).",
        'listNotes.output.home, listNotes.output.offices[]',
        'listNotes.output.author, listNotes.output.editor, listNotes.output.reviewer and 1 more',
      ].join('\n- '),
    );
    const Address = address({ $id: 'Address' });
    expect(() => buildRoute({ output: { home: Address, offices: t.Array(Address) } })).not.toThrow();
    // Three fields say themselves, and two objects that differ in one are two.
    const small = () => t.Object({ line: t.String(), city: t.String(), country: t.String() });
    expect(() => buildRoute({ output: { home: small(), office: small() } })).not.toThrow();
    const other = t.Object({ ...address().properties, city: t.Optional(t.String()) });
    expect(() => buildRoute({ output: { home: address(), office: other } })).not.toThrow();
  });

  it('refuses two different schemas of one name, across operations, errors and events', () => {
    const other = t.Object({ title: t.String() }, { $id: 'Note' });
    const sentence = (places: string) =>
      `Two different schemas are named "Note", in ${places}, and a $id is one type of OpenAPI and every SDK. Share one schema, or name the other after what it is, such as { $id: "NoteSummary" }.`;
    expect(() => buildPost({ output: { note: Note, other } })).toThrow(sentence(`the output of "listNotes"`));
    expect(() => buildPost({ output: { note: Note }, events: { note: other } })).toThrow(
      sentence(`the output of "listNotes" and in the events of "listNotes"`),
    );
  });
});

describe('what a route can carry', () => {
  it.each<[HttpMethod, Fields, string]>([
    [
      'GET',
      { effect: 'write' },
      "a GET only reads, and its effect is 'write'. Name its file after another method, such as index.post.ts.",
    ],
    ['DELETE', { effect: 'read' }, "a DELETE changes something, so its effect is 'delete' or 'write'."],
    [
      'GET',
      { maxBodyBytes: 1024 },
      'a GET has no body. Remove maxBodyBytes, or name its file after another method, such as index.post.ts.',
    ],
    [
      'GET',
      { http: { body: 'bytes' } },
      'a GET has no body. Remove http.body, or name its file after another method, such as index.post.ts.',
    ],
    [
      'DELETE',
      { http: { body: 'bytes' } },
      'a DELETE has no body. Remove http.body, or name its file after another method, such as index.post.ts.',
    ],
    [
      'POST',
      { http: { headers: { checksum: 'x-checksum' } }, input: { checksum: t.String() } },
      "http.headers is for a byte body, which has no place for other fields. Take them in the JSON body or the query, or state http.body: 'bytes'.",
    ],
    [
      'POST',
      { http: { body: 'bytes', headers: { checksum: 'x-checksum' } } },
      'http.headers cannot fill checksum from x-checksum. Name an input field that is one value or a list and is not in the path, and a header that no other field reads and that is not authorization, cookie, host, content-length or content-encoding.',
    ],
    [
      'POST',
      { http: { body: 'bytes' }, mcp: 'send_notes' },
      "an MCP tool neither takes bytes nor answers a file. Keep them on a route without mcp, and answer the file's address from the tool.",
    ],
    [
      'POST',
      { http: { body: 'bytes' }, task: true },
      'a task keeps JSON, neither bytes nor a file. Remove task.',
    ],
    [
      'GET',
      { http: { response: 'attachment' } },
      "http.response is 'attachment', and its output is JSON. Write output: Attachment, which says it alone.",
    ],
    [
      'GET',
      { output: Attachment, events: { step: t.String() } },
      'only a route with a JSON answer sends events, and this is a route that answers a file. Remove events.',
    ],
  ])('refuses a %s with %j', (method, patch, sentence) => {
    expect(() => buildRoute(patch, { method })).toThrow(refusal(sentence));
  });

  it('refuses a second operation at one address', () => {
    const base = service();
    const route = defineHandler({ description: 'List the notes.', handler: () => ({}) } as never) as never;
    const bound = ['listNotes', 'readNotes'].map((name) =>
      bindRoute(base, route, { method: 'GET', path: '/v1/notes', name }),
    );
    expect(() => base.mount(...(bound as never[])).build()).toThrow(
      'Operation "readNotes": another operation answers GET /v1/notes.',
    );
  });
});

describe('who may call', () => {
  it.each<[string, Fields, string]>([
    [
      'services with what a person presents',
      { actorKinds: ['service'], credentials: ['session', 'consent'] },
      "its credentials are a person's and its actorKinds admit services alone, so nobody could call it. Remove actorKinds, since its credentials already say who calls, or list 'machine' or 'api_key' in credentials.",
    ],
    [
      'people with the token of a machine',
      { actorKinds: ['user'], credentials: ['machine'] },
      "its credentials are a service's and its actorKinds admit people alone, so nobody could call it. Remove actorKinds, since its credentials already say who calls, or list 'session', 'consent' or 'api_key' in credentials.",
    ],
  ])('refuses %s, whom nobody is', (_who, patch, sentence) => {
    expect(() => buildRoute(patch)).toThrow(refusal(sentence));
    expect(() => buildTool(patch)).toThrow(refusal(sentence));
  });

  it.each<Fields>([
    { actorKinds: ['service'], credentials: ['session', 'machine'] },
    { actorKinds: ['user'], credentials: ['machine', 'consent'] },
    { actorKinds: ['user', 'service'], credentials: ['machine'] },
    // An API key is a person's or an organization's.
    { actorKinds: ['user'], credentials: ['api_key'] },
    { actorKinds: ['service'], credentials: ['api_key'] },
  ])('admits %j, which somebody presents', (patch) => {
    expect(() => buildRoute(patch)).not.toThrow();
  });
});

describe('what a tool can be', () => {
  it('refuses a name some hosts do not take, and events, which only a route sends', () => {
    expect(() => buildRoute({ mcp: 'ListNotes' })).toThrow(
      refusal(
        '"ListNotes" is not a tool name every host takes. Use up to 64 letters, digits and underscores, the first a lowercase letter, such as get_note.',
      ),
    );
    expect(() => buildTool({ events: { step: t.String() } })).toThrow(
      'defineTool does not take events. It takes input,',
    );
  });

  it('refuses a tool for a session alone, which no MCP client presents', () => {
    const sentence =
      "no MCP client presents a session, so nobody could call the tool list_notes. Add 'consent' to its credentials, for the applications a person allowed, or keep it on a route without mcp.";
    expect(() => buildTool({ credentials: ['session'] })).toThrow(refusal(sentence));
    expect(() => buildRoute({ mcp: 'list_notes', credentials: ['session'] })).toThrow(refusal(sentence));
    // A machine is no person, so a session is all that is left.
    expect(() => buildTool({ actorKinds: ['user'], credentials: ['session', 'machine'] })).toThrow(
      refusal(sentence),
    );
    expect(() => buildRoute({ credentials: ['session'] })).not.toThrow();
    expect(() => buildTool({ credentials: ['session', 'consent'] })).not.toThrow();
  });

  it('refuses a second tool of one name, unless a feature decides which one is offered', () => {
    const both = (first: Fields, second: Fields) => {
      const base = service({ features });
      const bound = [first, second].map((patch, index) =>
        bindRoute(
          base,
          defineHandler({
            description: 'Search the notes.',
            output: { count: t.Integer() },
            handler: () => ({ count: 0 }),
            ...patch,
          } as never) as never,
          { method: 'GET', path: `/v1/notes-${index}`, name: `searchNotes${index}` },
        ),
      );
      return base.mount(...(bound as never[])).build();
    };
    expect(() => both({ mcp: 'search_notes' }, { mcp: 'search_notes' })).toThrow(
      'Operations "searchNotes0" and "searchNotes1" are both the MCP tool search_notes. Give one of them a name of its own, mcp: \'another_name\'. Two share a name only when one requires a feature and the other is not offered with it: mcp: { name: \'search_notes\', unless: Feature.… }.',
    );
    expect(() =>
      both({ mcp: { name: 'search_notes', unless: 'sync' } }, { mcp: 'search_notes', requires: 'sync' }),
    ).not.toThrow();
    // The name of an operation is one more: a text that says it again is refused too.
    expect(() => both({ mcp: true }, { mcp: 'search_notes0' })).toThrow(
      'Operations "searchNotes0" and "searchNotes1" are both the MCP tool search_notes0.',
    );
  });

  it.each<[Fields, object]>([
    [{ mcp: true }, { name: 'list_notes', idempotent: true }],
    [
      { mcp: true, operationId: 'searchOldNotesV2' },
      { name: 'search_old_notes_v2', idempotent: true },
    ],
    [
      { mcp: { openWorld: false, idempotent: false } },
      { name: 'list_notes', openWorld: false, idempotent: false },
    ],
    [{ mcp: 'read_notes' }, { name: 'read_notes', idempotent: true }],
  ])('names the tool of %j after its operation, unless it says another name', (patch, tool) => {
    const [operation] = Object.values(buildRoute(patch).operations as Record<string, { mcp?: object }>);
    expect(operation?.mcp).toEqual(tool);
  });
});

describe('what an operation names of its application', () => {
  it.each<[Fields, Fields, string]>([
    [
      {},
      { errors: ['NOTE_BUSY'] },
      'Operation "listNotes": NOTE_BUSY is not an error of errors.ts. Declare it there; the standard ones are allowed without listing them.',
    ],
    [
      {},
      { requires: 'sync' },
      'Operation "listNotes" requires "sync", but the application declares no features: add features.ts with `export const Feature = defineFeatures({ features, resolve })`.',
    ],
    [
      { features },
      { requires: ['sync', 'calendar'] },
      'Operation "listNotes" requires "calendar", which features.ts does not declare; the declared features are sync, export.',
    ],
    [
      { features },
      { mcp: { name: 'list_notes', unless: 'calendar' } },
      'Operation "listNotes": its MCP tool names the feature "calendar" in unless, which features.ts does not declare.',
    ],
    [
      { features },
      { requires: 'sync', mcp: { name: 'list_notes', unless: 'sync' } },
      'Operation "listNotes" requires "sync" and its MCP tool is not offered with it, so nobody would be: keep one of them.',
    ],
    [
      {},
      { access: { action: 'edit', resource: 'project', id: 'projectId' } },
      'Operation "listNotes" asks access to project, but the application declares none: add policy.ts with `export default definePolicy({ resources, provider })`.',
    ],
    [
      { policy },
      { access: { action: 'delete', resource: 'project', id: 'projectId' } },
      'Operation "listNotes" asks to delete a project, which policy.ts does not declare.',
    ],
    [
      { policy },
      { access: { action: 'edit', resource: 'project', id: 'projectId' } },
      'Operation "listNotes": access reads the resource\'s id from projectId, which must be a required text field of the input, never null and with no codec of its own.',
    ],
    [
      {},
      { meter: 'notes.read' },
      'Operation "listNotes": meter sends usage to the application\'s meter; declare it in meter.ts with defineMeter.',
    ],
    [
      { meter },
      { meter: 'notes.write' },
      'Operation "listNotes": meter feature notes.write is not one meter.ts lists in features.',
    ],
    [
      { meter: { ...meter, check: undefined } },
      { meter: { feature: 'notes.read', check: true } },
      'Operation "listNotes": meter.check asks the meter\'s check before the call runs; state check in meter.ts.',
    ],
  ])('refuses, in an application with %j, %j', (app, patch, message) => {
    expect(() => buildRoute(patch, { app })).toThrow(new TypeError(message));
  });

  it.each([
    'bad feature!',
    { feature: 'notes.read', value: 1 },
    { feature: 'notes.read', check: 'yes' },
    { feature: 'notes.read', extra: true },
  ])('refuses the meter %j', (stated) => {
    expect(() => buildRoute({ meter: stated }, { app: { meter } })).toThrow(
      refusal(
        "meter takes a feature's name, or { feature, when, value, properties, check }: functions of its output and input, and check as true or a function of its input.",
      ),
    );
  });
});

it('refuses a secret in what a task keeps', () => {
  const Key = t.String({ secret: true });
  expect(() => buildPost({ task: true, output: { key: Key } })).toThrow(
    refusal('a task keeps its result until it expires, so its output marks nothing secret: true.'),
  );
});
