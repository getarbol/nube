/**
 * Searches: `query`, `limit` and `page`, and `{ object: 'search_result', data, hasMore, nextPage }`, in an
 * order that need not be that of the ids. A search only moves forward, by the `nextPage` of the page before.
 *
 * `SearchQuery` and `SearchResult` are the input and the output. `searchRange` and `searchOf` read a
 * database.
 */
import { Type } from 'typebox';
import type {
  TArray,
  TBoolean,
  TInteger,
  TLiteral,
  TNull,
  TObject,
  TOptional,
  TProperties,
  TSchema,
  TString,
  TUnion,
} from 'typebox';

import { refuse } from '../internal/checks';
import { withDefault } from './input';
import { ListLimit, pageName, pageUrl, queryObject } from './pagination';
import type { ListLimitOptions, ListQueryFields, PageUrl, SchemaName } from './pagination';
import { readSearch, searchDescription, searchField } from './search-query';
import type { SearchCondition, SearchConditions, SearchFields } from './search-query';

/** The longest `query`, in characters. */
const MAX_QUERY = 1000;
/** The longest `page`, in characters. */
const MAX_PAGE = 1000;
/** What a `page` is: text that only `searchOf` writes and `searchRange` reads. */
const PAGE = /^pag_[A-Za-z0-9_-]+$/u;

/** The TypeBox type of the `query` of a search: text for the caller, conditions for the handler. */
export type TSearchConditions<Fields extends SearchFields> = TString & {
  /** Without a query, everything matches. */
  default: '';
  /** What tells the type of a handler's `query`. */
  '~codec': {
    /** The conditions as they are: no text is written from them. */
    encode: (conditions: unknown) => SearchConditions<Fields>;
    /** The conditions a text asks. */
    decode: (query: unknown) => SearchConditions<Fields>;
  };
};
/** The query fields every search takes. */
// oxlint-disable-next-line typescript/consistent-type-definitions -- a type alias keeps the index signature that TypeBox's TProperties asks for.
export type SearchQueryFields<Fields extends SearchFields> = {
  /** What to look for: text for the caller, conditions for the handler. */
  query: TSearchConditions<Fields>;
  /** How many results a page holds. */
  limit: ListQueryFields['limit'];
  /** The `nextPage` of the page before. */
  page: TOptional<TString>;
};
/** The TypeBox type of a `SearchQuery`: the search fields and the route's own, one strict object. */
export type TSearchQuery<Fields extends SearchFields, Own extends TProperties> = TObject<
  SearchQueryFields<Fields> & Own
>;
/** What a handler receives of a search. */
export interface SearchQuery<Fields extends SearchFields = SearchFields> {
  /** What the caller looks for. It has no conditions when the caller sent no query: everything matches. */
  query: SearchConditions<Fields>;
  /** How many results the page holds at most. */
  limit: number;
  /** The `nextPage` of the page before, which `searchRange` reads. */
  page?: string | undefined;
  /** The order of the results, when the route takes one of its own. A page goes on in the order it began. */
  sort?: string | undefined;
}

/** What `searchOf` reads of a search, whatever fields it has. */
interface AskedSearch {
  /** What the caller looks for. */
  query: Pick<SearchConditions, 'match'> & {
    /** The conditions, of any field. */
    conditions: readonly SearchCondition[];
  };
  /** How many results the page holds at most. */
  limit: number;
  /** The order of the results, when the route takes one of its own. */
  sort?: string | undefined;
}

/**
 * What a page goes on from: the conditions and the order of its search, as 4 hexadecimal digits. They find
 * the mistake of sending a page with another query, and are too few to find out the query from the page.
 */
const searchMark = ({ query, sort }: Pick<AskedSearch, 'query' | 'sort'>): string => {
  // FNV-1a, http://www.isthe.com/chongo/tech/comp/fnv/ (read on 2026-12-27).
  let hash = 0x81_1c_9d_c5;
  for (const character of JSON.stringify([query, sort])) {
    hash = Math.imul(hash ^ (character.codePointAt(0) ?? 0), 0x01_00_01_93);
  }
  return (hash & 0xff_ff).toString(16).padStart(4, '0');
};

/** The `page` that goes on after a position. */
const pageAfter = (mark: string, position: string): string => {
  const bytes = new TextEncoder().encode(`${mark}${position}`);
  const text = btoa(String.fromCodePoint(...bytes));
  return `pag_${text.replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')}`;
};

/** The search a page belongs to and the position it goes on after, or null for text that is no page. */
const readPage = (page: string): { mark: string; position: string } | null => {
  try {
    const text = atob(page.slice('pag_'.length).replaceAll('-', '+').replaceAll('_', '/'));
    const bytes = Uint8Array.from(text, (character) => character.codePointAt(0) ?? 0);
    const said = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return { mark: said.slice(0, 4), position: said.slice(4) };
  } catch {
    return null;
  }
};

/**
 * The input of a search: `query`, `limit`, `page` and the route's own fields, such as `expand` or a `sort`.
 * Each searchable field gives the schema of its value, which says how a query compares it: `SearchText` by
 * its words, a date or a number by its order, and anything else by being equal.
 *
 * @example
 *   const input = SearchQuery(
 *     { status: NoteStatus, createdAt: Moment, text: SearchText },
 *     { sort: withDefault(t.Enum(['created', 'updated']), 'created') },
 *     { maximum: 50 },
 *   );
 *
 * @see [docs/guides/database.md](https://github.com/getarbol/nube/blob/main/docs/guides/database.md#search-with-searchrange-and-searchof)
 */
export const SearchQuery = <
  const Fields extends SearchFields,
  Own extends TProperties = Record<never, never>,
>(
  /** What a query may ask of, each with the schema of its value: `Nullable(UserId.schema)` also takes `null`. */
  fields: Fields,
  /**
   * The route's own query fields, or an object that has them. A field named `sort` is the order of the
   * results.
   */
  own?: Own | TObject<Own>,
  /** The bounds of `limit`. */
  options: ListLimitOptions = {},
): TSearchQuery<Fields, Own> => {
  const searchable = new Map(
    Object.entries(fields).map(([name, schema]) => [name, searchField(name, schema)]),
  );
  refuse(
    !searchable.size,
    'SearchQuery: name at least one field a query may ask of, such as { status: NoteStatus }.',
  );
  const conditions = (query: unknown) => readSearch(searchable, String(query));
  const reason = (query: unknown): string => {
    const search = conditions(query);
    return search.ok ? '' : search.message;
  };
  const query = Type.Refine(
    Type.Decode(
      Type.String({
        maxLength: MAX_QUERY,
        // What a caller looks for may name a person.
        secret: true,
        description: searchDescription(searchable),
      }),
      (text): SearchConditions => {
        const search = conditions(text);
        return search.ok ? search.value : { match: 'all', conditions: [] };
      },
    ),
    (text) => conditions(text).ok,
    reason,
  );
  const given = {
    query: withDefault(query, ''),
    limit: ListLimit(options),
    page: Type.Optional(
      Type.String({
        maxLength: MAX_PAGE,
        pattern: PAGE.source,
        description: 'The nextPage of the page before, with the same query and order.',
      }),
    ),
  };
  /** Whether a page goes on with the search it is sent with. */
  const goesOn = (input: { query?: string; page?: string; sort?: string }): boolean => {
    if (input.page === undefined) {
      return true;
    }
    const search = conditions(input.query ?? '');
    return search.ok && readPage(input.page)?.mark === searchMark({ query: search.value, sort: input.sort });
  };
  return Type.Refine(
    queryObject(given, { owner: 'SearchQuery', own }),
    (input) => goesOn(input as Parameters<typeof goesOn>[0]),
    () => 'page must be the nextPage of a search with the same query and order',
  ) as unknown as TSearchQuery<Fields, Own>;
};

/** The TypeBox type of a `SearchResult` of `Item`: always named, so `$id` is set. */
export type TSearchResult<Item extends TSchema> = TObject<
  {
    object: TLiteral<'search_result'>;
    data: TArray<Item>;
    hasMore: TBoolean;
    nextPage: TUnion<[TString, TNull]>;
    totalCount: TOptional<TInteger>;
  } & PageUrl
> & {
  /** The name OpenAPI gives it, `NoteSearchResult`. */
  readonly $id: string;
};
/** One page of a search, as a handler returns it. */
export interface SearchResult<Item> {
  /** Always `search_result`, the discriminator of a search response. */
  object: 'search_result';
  /** The results of this page, in the order of the search. */
  data: Item[];
  /** Whether more results lie beyond this page. */
  hasMore: boolean;
  /** What the next page is asked with, as `page`; null on the last one. */
  nextPage: string | null;
  /** How many results the search has, when the caller asked for it. */
  totalCount?: number;
}

/**
 * The output of a search, named after its item: `SearchResult(Note)` is `NoteSearchResult`. It also says its
 * `url`, the path it was read at, which Nube fills.
 *
 * @example
 *   const output = SearchResult(Note); // NoteSearchResult
 *
 * @see [docs/guides/database.md](https://github.com/getarbol/nube/blob/main/docs/guides/database.md#search-with-searchrange-and-searchof)
 */
export const SearchResult = <Item extends TSchema>(
  /** The schema of one result, which has a name of its own. */
  item: Item,
  options: SchemaName = {},
): TSearchResult<Item> =>
  Type.Object(
    {
      object: Type.Literal('search_result', { description: 'Always "search_result".' }),
      url: pageUrl(),
      data: Type.Array(item, { description: 'The results of this page, in the order of the search.' }),
      hasMore: Type.Boolean({ description: 'Whether more results lie beyond this page.' }),
      nextPage: Type.Union([Type.String(), Type.Null()], {
        description: 'What to send as page for the next one; null on the last.',
      }),
      totalCount: Type.Optional(
        Type.Integer({ minimum: 0, description: 'How many results the search has, when asked for.' }),
      ),
    },
    { $id: pageName('SearchResult', item, options), additionalProperties: false },
  ) as unknown as TSearchResult<Item>;

/** Which rows of a search to read from a store, as `searchRange` states them. */
export interface SearchRange {
  /** Where the page before ended, as `position` wrote it for its last row; undefined for the first page. */
  after: string | undefined;
  /** How many rows to read: one more than the page, so `searchOf` can tell whether more remain. */
  limit: number;
}

/**
 * Which rows to read for a page of a search: those after a position, and how many. Pass them, with the same
 * query, to `searchOf`.
 *
 * @example
 *   const { after, limit } = searchRange(search);
 *   const rows = await searchNotes(db, search.query, { after, limit });
 *   const page = searchOf(rows, search);
 *
 * @see [docs/guides/database.md](https://github.com/getarbol/nube/blob/main/docs/guides/database.md#search-with-searchrange-and-searchof)
 */
export const searchRange = (
  /** What the caller asked, as the handler received it. */
  query: Pick<SearchQuery, 'limit' | 'page'>,
): SearchRange => ({
  after: query.page === undefined ? undefined : readPage(query.page)?.position,
  limit: query.limit + 1,
});

/** What a page of a search says besides its rows. */
export interface SearchPageOptions<Item> {
  /**
   * Where a row is in the order of the search, which `searchRange` answers as `after` for the next page: its
   * id by default. For another order, what the order compares and then the id. The caller can read it, so it
   * holds no personal data.
   */
  position?: (row: Item) => string;
  /** How many results the search has. Leave it out unless the caller asked, since it costs a count. */
  totalCount?: number | undefined;
}

/**
 * The page of a search from the rows read with `searchRange(query)`: at most `limit` of them, and the
 * `nextPage` that goes on after the last.
 */
export const searchOf = <Item extends { readonly id: string }>(
  /** What the store answered to `searchRange`: up to one more than the page. */
  rows: readonly Item[],
  /** The same query `searchRange` was given. */
  query: AskedSearch,
  { position = ({ id }) => id, totalCount }: SearchPageOptions<Item> = {},
): SearchResult<Item> => {
  const page = rows.slice(0, query.limit);
  const last = rows.length > query.limit ? page.at(-1) : undefined;
  return {
    object: 'search_result',
    data: page,
    hasMore: last !== undefined,
    nextPage: last === undefined ? null : pageAfter(searchMark(query), position(last)),
    ...(totalCount === undefined ? {} : { totalCount }),
  };
};
