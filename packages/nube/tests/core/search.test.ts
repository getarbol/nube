/**
 * Searches: the language of a query, the conditions a handler receives, and pages that go on with their own
 * search.
 */
import { describe, expect, expectTypeOf, it } from 'bun:test';

import {
  Day,
  defineId,
  ListQuery,
  Metadata,
  Moment,
  Nullable,
  searchPage,
  SearchQuery,
  searchRange,
  SearchResult,
  SearchText,
  t,
} from '../../src';
import type { SearchCondition, Static } from '../../src';
import { checkSchema, readSchema, withDefault, withoutSecrets } from '../../src/schemas';

const NoteId = defineId('note');
const UserId = defineId('user');
const Note = t.Object({ id: NoteId.schema, object: NoteId.object }, { $id: 'Note' });

const fields = {
  assignee: Nullable(UserId.schema),
  createdAt: Moment,
  dueOn: Day,
  metadata: Metadata,
  pinned: t.Boolean(),
  sizeBytes: t.Integer({ minimum: 0 }),
  source: t.String({ maxLength: 40 }),
  status: t.Enum(['open', 'closed', 'archived']),
  text: SearchText,
};
const Search = SearchQuery(fields, { sort: withDefault(t.Enum(['created', 'updated']), 'created') });
const ana = UserId.create();
const luis = UserId.create();

/** What a handler receives of a query. */
const asked = (query: string) => readSchema(Search, { query }).query;
/** Why a query is refused. */
const refusal = (query: string) => checkSchema(Search, { query }).error?.issues;

describe('a query', () => {
  it('is conditions typed by the schema of each field', () => {
    expect(asked(`status:'open' AND createdAt>='2026-01-31' text~"the invoice" sizeBytes<10`)).toEqual({
      match: 'all',
      conditions: [
        { field: 'status', operator: 'is', values: ['open'], negated: false },
        {
          field: 'createdAt',
          operator: 'gte',
          value: Temporal.PlainDate.from('2026-01-31'),
          negated: false,
        },
        { field: 'text', operator: 'contains', value: 'the invoice', negated: false },
        { field: 'sizeBytes', operator: 'lt', value: 10, negated: false },
      ],
    });
  });

  it('asks for any, for what is not, for several and for none', () => {
    expect(asked(`status:'open,closed' or -assignee:'${ana}, ${luis}' OR assignee:null`)).toEqual({
      match: 'any',
      conditions: [
        { field: 'status', operator: 'is', values: ['open', 'closed'], negated: false },
        { field: 'assignee', operator: 'is', values: [ana, luis], negated: true },
        { field: 'assignee', operator: 'is', values: [null], negated: false },
      ],
    });
  });

  it('reads the key of a map, a boolean, a day and a comma inside a text', () => {
    expect(
      asked(`metadata['ref.no']:'A-15' pinned:true dueOn:'2026-01-31' source:'Ana, \\'the\\' "first" \\\\'`)
        .conditions,
    ).toEqual([
      { field: 'metadata', key: 'ref.no', operator: 'is', values: ['A-15'], negated: false },
      { field: 'pinned', operator: 'is', values: [true], negated: false },
      { field: 'dueOn', operator: 'is', values: [Temporal.PlainDate.from('2026-01-31')], negated: false },
      { field: 'source', operator: 'is', values: [`Ana, 'the' "first" \\`], negated: false },
    ]);
  });

  it('asks for what a map does not hold, when its keys may hold nothing', () => {
    const facts = t.Record(t.String({ pattern: '^[a-z]+$' }), Nullable(t.String({ maxLength: 40 })));
    const { query } = readSchema(SearchQuery({ facts }), {
      query: `facts['reason']:null -facts['city']:null`,
    });
    expect(query.conditions).toEqual([
      { field: 'facts', key: 'reason', operator: 'is', values: [null], negated: false },
      { field: 'facts', key: 'city', operator: 'is', values: [null], negated: true },
    ]);
  });

  it('is everything when it is empty or absent', () => {
    expect(asked('  ')).toEqual({ match: 'all', conditions: [] });
    expect(readSchema(Search, {})).toEqual({
      query: { match: 'all', conditions: [] },
      limit: 10,
      sort: 'created',
    });
  });

  it.each([
    [`status:'gone'`, 'must give status one of open, closed, archived'],
    [`status:'open,gone'`, 'must give status one of open, closed, archived'],
    [`status:open`, 'must write the value of status between quotes, at character 1'],
    [`status>'open'`, 'must compare status with :, and at character 1 it does not'],
    [`status:null`, 'must not ask for null of status, which always has a value'],
    [`status['a']:'open'`, 'must not give status a key'],
    [`text~'ab'`, 'must give text a text of 3 characters or more'],
    [`text:'invoice'`, 'must compare text with ~, and at character 1 it does not'],
    [`createdAt:'2026-01-31'`, 'must compare createdAt with >, >=, <, <=, and at character 1 it does not'],
    [
      `createdAt>'soon'`,
      'must give createdAt a value of its kind. A day, as YYYY-MM-DD, or an instant in RFC 3339 format.',
    ],
    [`sizeBytes>-1`, 'must give sizeBytes a number within its limits'],
    [`pinned:yes`, 'must give pinned true or false'],
    [`metadata:'A-15'`, "must name a key of metadata: metadata['reference']:'A-15'"],
    [`metadata['a b']:'A-15'`, "must name a key of metadata: metadata['reference']:'A-15'"],
    [
      `status:'open' AND pinned:true OR pinned:false`,
      'must join its conditions with AND or with OR, and never with both',
    ],
    [
      `status:'open' AND secret:'x'`,
      'must ask of assignee, createdAt, dueOn, metadata, pinned, sizeBytes, source, status, text, and at character 19 it does not',
    ],
    [
      `status:'open' AND`,
      "must be conditions such as status:'open' AND createdAt>='2026-01-31', and at character 15 there is none",
    ],
    [
      `(status:'open')`,
      "must be conditions such as status:'open' AND createdAt>='2026-01-31', and at character 1 there is none",
    ],
    [Array.from({ length: 11 }, () => 'pinned:true').join(' '), 'must have 10 conditions at most'],
  ])('refuses %s', (query, message) => {
    expect(refusal(query)).toEqual([{ code: 'custom', message, path: ['query'] }]);
  });

  it('never repeats what was written, which may name a person', () => {
    const messages = [`ana_rojas:'1'`, `source:1020304050`, `text~'an'`, `ana rojas 1020304050`].flatMap(
      (query) => refusal(query)?.map(({ message }) => message) ?? [],
    );
    expect(messages).toHaveLength(4);
    expect(messages.join(' ')).not.toMatch(/ana|rojas|1020304050|'an'/v);
    expect(withoutSecrets(Search, { query: `text~'Ana Rojas'`, limit: 10 })).toEqual({ limit: 10 });
  });

  it('is read in time by its length, whatever it says', () => {
    const started = performance.now();
    for (const text of [`text~'${'\\'.repeat(980)}`, `a${' '.repeat(990)}b`, 'a'.repeat(1000)]) {
      expect(refusal(text)).toHaveLength(1);
    }
    expect(performance.now() - started).toBeLessThan(500);
  });

  it('has a type for each field and operator', () => {
    type Condition = SearchCondition<typeof fields>;
    type On<Field> = Extract<Condition, { field: Field }>;
    expectTypeOf<On<'status'>['values']>().toEqualTypeOf<('open' | 'closed' | 'archived')[]>();
    expectTypeOf<On<'assignee'>['values']>().toEqualTypeOf<(`user_${string}` | null)[]>();
    expectTypeOf<On<'text'>['operator']>().toEqualTypeOf<'contains'>();
    expectTypeOf<On<'createdAt'>['operator']>().toEqualTypeOf<'gt' | 'gte' | 'lt' | 'lte'>();
    expectTypeOf<On<'dueOn'>['operator']>().toEqualTypeOf<'is' | 'gt' | 'gte' | 'lt' | 'lte'>();
    expectTypeOf<On<'metadata'>['key']>().toEqualTypeOf<string>();
    expectTypeOf<Static<typeof Search>['query']['conditions'][number]>().toEqualTypeOf<Condition>();
  });
});

describe('SearchQuery', () => {
  it('says in the contract how to write a query', () => {
    const { properties } = SearchQuery({ status: fields.status, assignee: fields.assignee }) as unknown as {
      properties: Record<string, { description: string }>;
    };
    expect(properties.query?.description).toContain(
      'Fields: status (: open | closed | archived), assignee (: | null).',
    );
  });

  it('refuses a field no query can ask of, and one it already has', () => {
    expect(() => SearchQuery({ place: t.Object({ city: t.String() }) })).toThrow(
      '"place" holds no single kind of value',
    );
    expect(() => SearchQuery({ 'due-on': Day })).toThrow('"due-on" is no name a query can write');
    expect(() => SearchQuery({})).toThrow('name at least one field');
    expect(() => SearchQuery({ status: fields.status }, { page: t.Integer() })).toThrow(
      'SearchQuery: "page" is a search field. Name the filter for what it filters.',
    );
  });
});

describe('the pages of a search', () => {
  const notes = Array.from({ length: 5 }, (_, index) => ({
    id: NoteId.create(),
    object: 'note' as const,
    updatedOn: `2026-01-0${index + 1}`,
  }));
  /** The page a caller asks, as a store that keeps the order of `notes` reads it. */
  const search = (input: object) => {
    const asking = readSchema(Search, input);
    const { after, limit } = searchRange(asking);
    const start = after === undefined ? 0 : notes.findIndex(({ id }) => id === after) + 1;
    return searchPage(notes.slice(start, start + limit), asking);
  };

  it('go on until none remains', () => {
    const query = `status:'open'`;
    const first = search({ query, limit: 2 });
    expect(first).toMatchObject({ object: 'search_result', data: notes.slice(0, 2), hasMore: true });
    const second = search({ query, limit: 2, page: first.nextPage });
    expect(second).toMatchObject({ data: notes.slice(2, 4), hasMore: true });
    const last = search({ query, limit: 2, page: second.nextPage });
    expect(last).toEqual({
      object: 'search_result',
      data: notes.slice(4),
      hasMore: false,
      nextPage: null,
    });
  });

  it('take the same search written another way, and refuse another search', () => {
    const page = search({ query: `status:'open' AND pinned:true`, limit: 2 }).nextPage;
    expect(search({ query: `status:"open"  pinned:true`, limit: 3, page }).data).toHaveLength(3);
    for (const other of [
      { query: `status:'closed' AND pinned:true` },
      { query: `status:'open' AND pinned:true`, sort: 'updated' },
      {},
    ]) {
      expect(checkSchema(Search, { ...other, page }).error?.issues).toEqual([
        {
          code: 'custom',
          message: 'page must be the nextPage of a search with the same query and order',
          path: [],
        },
      ]);
    }
    expect(checkSchema(Search, { page: 'pag_x' }).success).toBe(false);
    expect(checkSchema(Search, { page: notes[0]?.id }).success).toBe(false);
  });

  it('go on from a position of the order, and count when asked', () => {
    const asking = readSchema(Search, { sort: 'updated', limit: 1 });
    const page = searchPage(notes, asking, {
      position: ({ updatedOn, id }) => `${updatedOn} ñ ${id}`,
      totalCount: 5,
    });
    expect(page.totalCount).toBe(5);
    const next = readSchema(Search, { sort: 'updated', limit: 1, page: page.nextPage });
    expect(searchRange(next)).toEqual({ after: `2026-01-01 ñ ${notes[0]?.id}`, limit: 2 });
  });

  it('are named after their item', () => {
    expect(SearchResult(Note).$id).toBe('NoteSearchResult');
    expect(() => SearchResult(t.Object({}))).toThrow('SearchResult: name the item with a $id');
    expect(checkSchema(SearchResult(Note), search({ limit: 2 })).success).toBe(true);
    // A list has other pages: the ids its caller already holds.
    expect(Object.keys((ListQuery(NoteId) as unknown as { properties: object }).properties)).not.toContain(
      'page',
    );
  });
});
