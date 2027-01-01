/**
 * What a caller asks an answer to bring: related objects by their scope, ranges in the query, and pages that
 * say their url.
 */
import { describe, expect, expectTypeOf, it } from 'bun:test';

import {
  Bounds,
  defineErrors,
  defineHandler,
  defineId,
  Deleted,
  Expand,
  Expandable,
  instantBounds,
  isInBounds,
  List,
  ListQuery,
  Moment,
  nube,
  searchPage,
  SearchQuery,
  searchRange,
  SearchResult,
  SearchText,
  sliceList,
  t,
  Timestamp,
} from '../../src';
import type { Static } from '../../src';
import { bindRoute } from '../../src/bind';
import { createApiClient } from '../../src/client';
import { createOpenApi } from '../../src/core/documents/openapi';
import { mcp } from '../../src/mcp';
import { createTestHandler } from '../../src/testing';

const NoteId = defineId('note');
const AuthorId = defineId('author');
const Author = t.Object(
  { id: AuthorId.schema, object: AuthorId.object, fullName: t.String() },
  { $id: 'Author' },
);
const Note = t.Object(
  { id: NoteId.schema, object: NoteId.object, author: Expandable(AuthorId, Author), createdAt: Timestamp },
  { $id: 'Note' },
);
type Note = Static<typeof Note>;

const ana = { id: AuthorId.create(), object: 'author' as const, fullName: 'Ana Prueba' };
const notes = ['2026-01-01T12:00:00Z', '2026-01-02T04:00:00Z', '2026-01-02T12:00:00Z'].map((createdAt) => ({
  id: NoteId.create(),
  object: 'note' as const,
  createdAt: Temporal.Instant.from(createdAt),
}));
const [oldest, middle, newest] = notes.map(({ id }) => id);
const toNote = (stored: (typeof notes)[number], whole: boolean): Note => ({
  ...stored,
  author: whole ? ana : ana.id,
});

const AUTHORS_READ = 'notebook:authors:read';
const routes = {
  get: defineHandler({
    title: 'Get a note',
    description: 'Read one note.',
    permissions: ['notebook:notes:read'],
    openapi: true,
    input: { noteId: NoteId.schema, expand: Expand({ author: AUTHORS_READ }) },
    output: Note,
    handler: ({ input }) =>
      toNote(
        notes.find(({ id }) => id === input.noteId) ?? (notes[0] as (typeof notes)[number]),
        input.expand.includes('author'),
      ),
  }),
  list: defineHandler({
    title: 'List notes',
    description: 'List the notes, newest first.',
    permissions: ['notebook:notes:read'],
    openapi: true,
    mcp: 'list_notes',
    input: ListQuery(NoteId, {
      createdAt: t.Optional(Bounds(Moment)),
      expand: Expand({ 'data.author': AUTHORS_READ }),
    }),
    output: List(Note, { url: true }),
    handler: ({ input }) => {
      const range = instantBounds(input.createdAt, 'America/Bogota');
      const found = notes.filter(({ createdAt }) => isInBounds(createdAt, range));
      const whole = input.expand.includes('data.author');
      return sliceList(
        found.map((note) => toNote(note, whole)),
        input,
      );
    },
  }),
  search: defineHandler({
    title: 'Search notes',
    description: 'Search the notes.',
    permissions: ['notebook:notes:read'],
    openapi: true,
    mcp: 'search_notes',
    input: SearchQuery(
      { text: SearchText, createdAt: Moment },
      { expand: Expand({ totalCount: false, 'data.author': AUTHORS_READ }) },
    ),
    output: SearchResult(Note),
    handler: ({ input }) => {
      const { after, limit } = searchRange(input);
      const start = after === undefined ? 0 : notes.findIndex(({ id }) => id === after) + 1;
      const rows = notes.slice(start, start + limit).map((note) => toNote(note, false));
      const totalCount = input.expand.includes('totalCount') ? notes.length : undefined;
      return searchPage(rows, input, { totalCount });
    },
  }),
};
const base = nube({
  name: 'notebook',
  namespace: 'notebook',
  title: 'Notebook',
  version: '1',
  origin: 'https://notebook.example.test',
  tokens: { issuer: 'https://issuer.example.test' },
  mcp: {},
  errors: defineErrors({}),
});
const app = base
  .mount(
    bindRoute(base, routes.get, { method: 'GET', path: '/v1/notes/{noteId}', name: 'getNote' }),
    bindRoute(base, routes.list, { method: 'GET', path: '/v1/notes', name: 'listNotes' }),
    bindRoute(base, routes.search, { method: 'GET', path: '/v1/notes/search', name: 'searchNotes' }),
  )
  .build();
/** A caller with these scopes. */
const callerWith = (scope: string) => {
  const dispatch = createTestHandler(app, {
    basePath: '/api',
    transports: [mcp({ scope: false })],
    verify: async () => ({ sub: 'user_1', client_id: 'web', org_id: 'org_1', scope }),
  });
  const headers = { authorization: 'Bearer token' };
  return (path: string, init: RequestInit = {}) =>
    dispatch(
      new Request(new URL(path.replace(/^(?=\/(?!mcp|api))/v, '/api/v1'), 'https://notebook.example.test'), {
        ...init,
        headers: { ...headers, ...init.headers },
      }),
      {},
    );
};
const reader = callerWith('notebook:notes:read');
const librarian = callerWith(`notebook:notes:read ${AUTHORS_READ}`);
const readAnswer = async (response: Promise<Response>) =>
  (await (await response).json()) as Record<string, unknown>;

describe('expand', () => {
  it('answers the id, or the whole resource to who may read it', async () => {
    expect(await readAnswer(reader(`/notes/${oldest}`))).toMatchObject({ author: ana.id });
    expect(await readAnswer(librarian(`/notes/${oldest}?expand[]=author`))).toMatchObject({ author: ana });
    expect(await readAnswer(librarian('/notes?expand=data.author&limit=1'))).toMatchObject({
      data: [{ id: newest, author: ana }],
    });
  });

  it('refuses a caller without the scope before the handler runs, and says which one', async () => {
    const refused = await reader(`/notes/${oldest}?expand[]=author`);
    expect(refused.status).toBe(403);
    expect(await refused.json()).toMatchObject({ code: 'FORBIDDEN' });
    expect(refused.headers.get('www-authenticate')).toContain(
      `error="insufficient_scope", scope="notebook:notes:read ${AUTHORS_READ}"`,
    );
    expect((await reader('/notes/search?expand[]=totalCount')).status).toBe(200);
    expect((await reader('/notes/search?expand[]=totalCount&expand[]=data.author')).status).toBe(403);
  });

  it('refuses a path the route does not take', async () => {
    expect(await readAnswer(librarian(`/notes/${oldest}?expand[]=comments`))).toMatchObject({
      code: 'INVALID_INPUT',
      errors: [{ pointer: '/expand/0', detail: 'must be "author"' }],
    });
  });

  it('gives the handler the paths it declares, none by default', () => {
    expectTypeOf<Static<typeof routes.list.input>['expand']>().toEqualTypeOf<'data.author'[]>();
  });

  it.each([
    [
      { input: { filter: t.Object({ expand: Expand({ author: AUTHORS_READ }) }) }, output: Note },
      'Operation "readNote": input.filter.expand is an Expand inside another schema',
    ],
    [
      { input: { expand: Expand({ 'data.author': false }) }, output: Note },
      'Operation "readNote": a caller may expand "data.author", which its output does not have.',
    ],
    [
      { input: { expand: Expand({ author: 'library:authors:read' }) }, output: Note },
      'Operation "readNote": "library:authors:read" is no scope of this service.',
    ],
  ])('refuses at build what would not work: %#', (contract, message) => {
    const route = defineHandler({
      description: 'Read a note.',
      permissions: ['notebook:notes:read'],
      ...contract,
      handler: () => toNote(notes[0] as (typeof notes)[number], false),
    } as never);
    const mounted = base.mount(
      bindRoute(base, route, { method: 'POST', path: '/v1/note', name: 'readNote' }),
    );
    expect(() => mounted.build()).toThrow(message);
  });

  it('answers what is left of a resource that is gone', async () => {
    const Kept = t.Object({
      id: NoteId.schema,
      author: Expandable(AuthorId, t.Union([Author, Deleted(AuthorId)])),
    });
    const gone = { id: ana.id, object: 'author' as const, deleted: true as const };
    const route = defineHandler({
      description: 'Read a note.',
      permissions: ['notebook:notes:read'],
      openapi: true,
      input: { noteId: NoteId.schema, expand: Expand({ author: false }) },
      output: Kept,
      handler: ({ input }) => ({
        id: input.noteId,
        author: input.expand.includes('author') ? gone : gone.id,
      }),
    });
    const built = base
      .mount(bindRoute(base, route, { method: 'GET', path: '/v1/kept/{noteId}', name: 'getKept' }))
      .build();
    const dispatch = createTestHandler(built, {
      basePath: '/api',
      transports: [mcp({ scope: false })],
      verify: async () => ({
        sub: 'user_1',
        client_id: 'web',
        org_id: 'org_1',
        scope: 'notebook:notes:read',
      }),
    });
    const url = `https://notebook.example.test/api/v1/kept/${oldest}?expand[]=author`;
    const request = new Request(url, { headers: { authorization: 'Bearer token' } });
    expect(await readAnswer(dispatch(request, {}))).toEqual({ id: oldest, author: gone });
    const { components } = createOpenApi(built) as { components: { schemas: object } };
    expect(components.schemas).toMatchObject({ Author: {}, DeletedAuthor: {} });
  });

  it('names paths, one at least', () => {
    expect(() => Expand({})).toThrow('name at least one path');
    expect(() => Expand({ 'data[].author': false })).toThrow('"data[].author" is no path');
  });
});

describe('a range in the query', () => {
  const listIds = async (query: string) =>
    ((await readAnswer(reader(`/notes?${query}`))).data as { id: string }[]).map(({ id }) => id);

  it('takes whole days of a time zone, and instants', async () => {
    // 04:00 of the 2nd in UTC is still the 1st in Bogotá.
    expect(await listIds('createdAt[lte]=2026-01-01')).toEqual<unknown>([middle, oldest]);
    expect(await listIds('createdAt[gt]=2026-01-01')).toEqual<unknown>([newest]);
    expect(await listIds('createdAt[gte]=2026-01-02T04:00:00Z')).toEqual<unknown>([newest, middle]);
  });

  it('says where it is wrong', async () => {
    const wrong = async (query: string) => (await readAnswer(reader(`/notes?${query}`))).errors;
    expect(await wrong('createdAt[gte]=soon')).toMatchObject([{ pointer: '/createdAt/gte' }]);
    expect(await wrong('createdAt[gte]=2026-01-01&createdAt[gt]=2026-01-01')).toMatchObject([
      { pointer: '/createdAt', detail: 'must take gt or gte, and lt or lte, not both' },
    ]);
    expect(await wrong('createdAt=2026-01-01')).toMatchObject([{ pointer: '/createdAt' }]);
    expect(await wrong('createdAt[eq]=2026-01-01')).toMatchObject([{ pointer: '/createdAt[eq]' }]);
  });
});

describe('the url of a page', () => {
  it('is the path that answered, without its query', async () => {
    const page = await readAnswer(reader('/notes?limit=1'));
    expect(page).toMatchObject({ object: 'list', url: '/api/v1/notes', hasMore: true });
    expect(Object.keys(page)).toEqual(['object', 'url', 'data', 'hasMore']);
    expect(await readAnswer(reader('/notes/search'))).toMatchObject({
      object: 'search_result',
      url: '/api/v1/notes/search',
    });
  });

  it('is only of a list that asks for it', () => {
    expect(Object.keys((List(Note) as unknown as { properties: object }).properties)).toEqual([
      'object',
      'data',
      'hasMore',
    ]);
    expectTypeOf<Static<ReturnType<typeof List<typeof Note>>>>().not.toHaveProperty('url');
    expectTypeOf<Static<typeof routes.list.output>>().toHaveProperty('url');
  });
});

it('says in OpenAPI how to write each parameter, and the scopes of what is expanded', async () => {
  const document = await readAnswer(reader('/api/openapi.json'));
  const listParameters = (path: string) =>
    Object.fromEntries(
      (document as unknown as { paths: Record<string, { get: { parameters: { name: string }[] } }> }).paths[
        path
      ]?.get.parameters.map(({ name, ...parameter }) => [name, parameter]) ?? [],
    );
  expect(listParameters('/v1/notes')).toMatchObject({
    createdAt: {
      style: 'deepObject',
      explode: true,
      schema: { type: 'object', properties: { gte: { $ref: '#/components/schemas/Moment' } } },
    },
    expand: { style: 'form', explode: false, schema: { 'x-expand': { 'data.author': AUTHORS_READ } } },
  });
  expect(JSON.stringify(document)).toContain(`"${AUTHORS_READ}":"Read authors."`);
});

describe('an agent', () => {
  /** What a tool answers to a caller. */
  const toolAnswer = async (caller: typeof reader, name: string, input: object) => {
    const response = await caller('/mcp', {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: { name, arguments: input },
      }),
    });
    const text = await response.text();
    const line = text.split('\n').find((sent) => sent.startsWith('data:'));
    return JSON.parse(line?.slice('data:'.length) ?? text) as {
      result: { isError?: boolean; structuredContent: object };
    };
  };

  it('sends a range as an object, and reads a page without a url', async () => {
    const { result } = await toolAnswer(reader, 'list_notes', { createdAt: { gt: '2026-01-01' } });
    expect(result.structuredContent).toEqual({
      object: 'list',
      data: [expect.objectContaining({ id: newest })],
      hasMore: false,
    });
  });

  it('expands what its scopes admit alone', async () => {
    const input = { expand: ['data.author'], limit: 1 };
    const refused = await toolAnswer(reader, 'list_notes', input);
    expect(refused.result).toMatchObject({ isError: true });
    expect(JSON.stringify(refused.result)).toContain('FORBIDDEN');
    const { result } = await toolAnswer(librarian, 'list_notes', input);
    expect(result.structuredContent).toMatchObject({ data: [{ author: ana }] });
  });
});

describe('the web client', () => {
  /** A client of these reads for a caller, and the queries it sends. */
  const reading = (caller = reader) => {
    const sent: string[] = [];
    const reads = (operation: keyof typeof app.operations) => ({
      name: operation,
      method: 'GET',
      path: app.operations[operation].http?.path ?? '',
      input: app.operations[operation].input,
      invalidates: [],
      errors: [],
      effect: 'read',
    });
    const api = createApiClient<Record<string, Record<string, never>>>(
      {
        base: '/api',
        problems: {},
        groups: { notes: { list: reads('listNotes'), search: reads('searchNotes') } },
      },
      {
        origin: 'https://notebook.example.test',
        getAccessToken: async () => 'token',
        fetch: async (url) => {
          const { pathname, search } = new URL(String(url));
          sent.push(decodeURIComponent(search));
          return await caller(`${pathname.replace('/api/v1', '')}${search}`);
        },
      },
    );
    return { api, sent };
  };

  it('writes a range as a key for each bound', async () => {
    const { api, sent } = reading();
    const list = api.notes?.list as unknown as (input: object) => Promise<{ data: { id: string }[] }>;
    const page = await list({ createdAt: { gt: '2026-01-01', lt: undefined }, limit: 5 });
    expect(page.data.map(({ id }) => id)).toEqual<unknown>([newest]);
    expect(sent).toEqual(['?createdAt[gt]=2026-01-01&limit=5']);
    await expect(list({ createdAt: Temporal.PlainDate.from('2026-01-01') })).rejects.toThrow(
      'createdAt: a query or header value is text',
    );
  });

  it('leaves out what a page does not expand, from the call and from the key', async () => {
    const { api, sent } = reading(librarian);
    interface Options {
      queryKey: unknown[];
    }
    const list = api.notes?.list as unknown as ((input: object) => Promise<{ data: { author: unknown }[] }>) &
      Record<'queryOptions' | 'infiniteQueryOptions' | 'allQueryOptions', (input: object) => Options>;
    const whole = await list({ limit: 1, expand: [false, 'data.author'] });
    const bare = await list({ limit: 1, expand: [false] });
    expect([whole, bare].map(({ data: [note] }) => note?.author)).toEqual([ana, ana.id]);
    expect(sent).toEqual(['?limit=1&expand=data.author', '?limit=1']);
    const keys = (input: object) =>
      [list.queryOptions, list.infiniteQueryOptions, list.allQueryOptions].map(
        (options) => options(input).queryKey,
      );
    expect(keys({ expand: [false] })).toEqual(keys({}));
    expect(keys({ expand: [false, 'data.author'] })).toEqual(keys({ expand: ['data.author'] }));
  });

  it('asks each next page of a search with its nextPage', async () => {
    const { api } = reading();
    const { infiniteQueryOptions } = api.notes?.search as unknown as {
      infiniteQueryOptions: (input: object) => {
        queryFn: (context: object) => Promise<{ data: { id: string }[]; nextPage: string | null }>;
        getNextPageParam: (page: unknown) => string | undefined;
      };
    };
    const { queryFn, getNextPageParam } = infiniteQueryOptions({ limit: 2 });
    const { signal } = new AbortController();
    const first = await queryFn({ pageParam: undefined, signal });
    expect(getNextPageParam(first)).toBe<unknown>(first.nextPage);
    const last = await queryFn({ pageParam: getNextPageParam(first), signal });
    expect([...first.data, ...last.data].map(({ id }) => id)).toEqual<unknown>([oldest, middle, newest]);
    expect(getNextPageParam(last)).toBeUndefined();
  });
});
