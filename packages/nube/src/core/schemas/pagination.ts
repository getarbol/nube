/**
 * The one list contract, Stripe's: a list takes `limit`, `startingAfter` and `endingBefore` and answers
 * `{ object: 'list', data, hasMore }`, newest first. `startingAfter` and `endingBefore` are item ids, so a
 * client pages with ids it already holds: the last item's id for the next page, the first item's for the
 * previous one. Ids sort by when they were made (`defineId`), so a list ordered by id is ordered by time,
 * and an id keeps its place after its item is deleted: there is no cursor to encode, tamper with or expire.
 *
 * `ListQuery` and `List` are the two schemas of a list route, its input and its output. `listRange` says which
 * rows to read from a database and `listOf` makes the list from them; `sliceList` cuts the list from items
 * held in memory. Each `List` is a named schema, so an OpenAPI document carries it
 * once as `#/components/schemas/<name>` and every SDK generated from it shares its type.
 */
import { Type } from 'typebox';
import type {
  TArray,
  TBoolean,
  TInteger,
  TLiteral,
  TObject,
  TOptional,
  TProperties,
  TSchema,
  TString,
} from 'typebox';

import { refuse } from '../internal/checks';
import type { IdKind } from './ids';
import { withDefault } from './input';

/** A public schema name: an SDK type in every language generated from the document. */
const SCHEMA_NAME = /^[A-Z][A-Za-z0-9]{0,127}$/;

/** `desc` lists the greatest id, the newest item, first; `asc` the oldest first. */
export type ListOrder = 'asc' | 'desc';

/** How many items a list gives at once. */
interface ListLimitOptions {
  /**
   * The most items a caller may ask for.
   *
   * @default 100
   */
  maximum?: number;
  /** How many a caller that says nothing gets: 10, or the maximum when it is lower. */
  default?: number;
}
/** How the ids of a list go. */
interface ListOrderOptions {
  /**
   * `desc` has the newest first, since an id of `defineId` begins with its time.
   *
   * @default 'desc'
   */
  order?: ListOrder;
}
/** What names a schema that OpenAPI publishes by itself. */
export interface SchemaName {
  /** Its PascalCase name. Without it, the name follows from that of the schema it is made of. */
  $id?: string;
}

/**
 * A list's `limit`: an integer from 1 to `maximum` (100), `default` (10, or the maximum when it is lower)
 * when the caller sends none. A list whose items are costly lowers the maximum:
 * `ListQuery(NoteId, {}, { maximum: 20 })`. A default outside 1 to the maximum, or a value that is not an integer,
 * throws a TypeError.
 */
export const ListLimit = (options: ListLimitOptions = {}): ListQueryFields['limit'] => {
  const { maximum = 100, default: fallback = Math.min(10, maximum) } = options;
  refuse(
    !(Number.isInteger(maximum) && Number.isInteger(fallback) && fallback >= 1 && fallback <= maximum),
    'A list limit has an integer default from 1 to its integer maximum.'
  );
  const limit = withDefault(
    Type.Integer({
      minimum: 1,
      maximum,
      description: `How many items to return, from 1 to ${maximum}. Defaults to ${fallback}.`,
    }),
    fallback
  );
  return limit;
};

/** The query fields every list takes, whose item ids match `Id`. */
// oxlint-disable-next-line typescript/consistent-type-definitions -- a type alias keeps the index signature that TypeBox's TProperties asks for.
export type ListQueryFields<Id extends TSchema = TString> = {
  /** How many items a page holds. Its default makes it optional for the caller and a number for the handler. */
  limit: TInteger & {
    /** How many a caller that says nothing gets. */
    default: number;
  };
  /** The id the next page follows: that of the last item of the page before. */
  startingAfter: TOptional<Id>;
  /** The id the previous page ends at: that of the first item of the page after. */
  endingBefore: TOptional<Id>;
};

/** The id schema a list's `startingAfter` and `endingBefore` take: an id kind's, or the schema given. */
export type ListIdSchema<Id> = Id extends IdKind<infer Prefix> ? IdKind<Prefix>['schema'] : Id;

/** The TypeBox type of a `ListQuery`: the list fields and the list's own filters, one strict object. */
export type TListQuery<Id extends TSchema, Filters extends TProperties> = TObject<
  ListQueryFields<Id> & Filters
>;

/** The list query a handler receives, its default limit applied. */
export interface ListQuery<Id extends string = string> {
  /** How many items the page holds at most. */
  limit: number;
  /** An item id: the page starts with the item after it, in the list's order. */
  startingAfter?: Id | undefined;
  /** An item id: the page ends with the item before it, in the list's order. */
  endingBefore?: Id | undefined;
}

/** The fields a list's filters may not redeclare. */
const LIST_FIELDS = ['limit', 'startingAfter', 'endingBefore'] as const;

/**
 * The input of a list: `limit` (`ListLimit`), `startingAfter` and `endingBefore`, then the list's own filters,
 * as one strict object. `id` is the item's id kind (`NoteId`) or id schema, so a malformed or foreign id is
 * refused as invalid input before the handler runs, and the id is declared once for the resource, its routes
 * and its lists. A filter named like a list field throws a TypeError.
 *
 * @see [docs/guides/database.md](https://github.com/getarbol/nube/blob/main/docs/guides/database.md#list-with-listrange-and-listof)
 * @example
 * const input = ListQuery(NoteId, { status: t.Optional(NoteStatus) }, { maximum: 20 });
 */
export const ListQuery = <
  Id extends IdKind<string> | TSchema,
  Filters extends TProperties = Record<never, never>,
>(
  /** What `defineId` made for the items. */
  id: Id,
  /** The list's own query fields, each optional. */
  filters?: Filters,
  /** The bounds of `limit`. */
  options: ListLimitOptions = {}
): TListQuery<ListIdSchema<Id> & TSchema, Filters> => {
  const taken = LIST_FIELDS.find((field) => Object.hasOwn(filters ?? {}, field));
  refuse(taken !== undefined, `ListQuery: "${taken}" is a list field. Name the filter for what it filters.`);
  const schema: TSchema = 'prefix' in id && 'schema' in id ? id.schema : (id as TSchema);
  const query = Type.Object(
    {
      limit: ListLimit(options),
      startingAfter: Type.Optional(
        Type.With(schema, {
          description:
            'An item id. The page starts with the item after it: send the last id of a page for the next.',
        })
      ),
      endingBefore: Type.Optional(
        Type.With(schema, {
          description:
            'An item id. The page ends with the item before it: send the first id of a page for the previous.',
        })
      ),
      ...filters,
    },
    { additionalProperties: false }
  ) as unknown as TListQuery<ListIdSchema<Id> & TSchema, Filters>;
  return query;
};

/** The TypeBox type of a `List` of `Item`: always named, so `$id` is set. */
export type TList<Item extends TSchema> = TObject<{
  object: TLiteral<'list'>;
  data: TArray<Item>;
  hasMore: TBoolean;
}> & {
  /** The name OpenAPI gives it, `NoteList`. */
  readonly $id: string;
};
/** One page of a list, as a handler returns it. */
export interface List<Item> {
  /** Always `list`, the discriminator of a list response. */
  object: 'list';
  /** The items of this page, in the list's order: newest first unless the list says otherwise. */
  data: Item[];
  /** Whether more items lie beyond this page, in the direction it was read. */
  hasMore: boolean;
}

/** The name of a schema that holds others: the `$id` of what it holds and how, `NoteList`, or the one given. */
export const namedAfter = (held: TSchema, kind: 'List' | 'Lookup', options: SchemaName): string => {
  const itemId = (held as { $id?: unknown }).$id;
  const name = options.$id ?? (typeof itemId === 'string' ? `${itemId}${kind}` : '');
  refuse(
    !SCHEMA_NAME.test(name),
    name
      ? `${kind} "${name}" needs a PascalCase schema name, such as Note${kind}.`
      : `${kind}: name the item with a $id, such as t.Object({ … }, { $id: "Note" }), or pass { $id: "Note${kind}" }.`
  );
  return name;
};

/**
 * The output of a list of `item`, named `<Item>List` after the item's `$id` (`Note` gives `NoteList`), or by
 * `$id` when given. The name is a PascalCase schema name of up to 128 characters; an item without a `$id`
 * and no `$id` given, or any other name, throws a TypeError. Each list has its own name: a build refuses two
 * different shapes under one `$id`.
 *
 * @see [docs/guides/database.md](https://github.com/getarbol/nube/blob/main/docs/guides/database.md#list-with-listrange-and-listof)
 * @example
 * const output = List(Note); // NoteList
 */
export const List = <Item extends TSchema>(
  /** The schema of one item, which has a name of its own. */
  item: Item,
  options: SchemaName = {}
): TList<Item> => {
  const name = namedAfter(item, 'List', options);
  const list = Type.Object(
    {
      object: Type.Literal('list', { description: 'Always "list".' }),
      data: Type.Array(item, { description: 'The items of this page, in the list’s order.' }),
      hasMore: Type.Boolean({ description: 'Whether more items lie beyond this page.' }),
    },
    { $id: name, additionalProperties: false }
  ) as TList<Item>;
  return list;
};

/** Which rows of a list to read from a store, as `listRange` states them. */
export interface ListRange<Id extends string = string> {
  /**
   * The bounds on the id: `lt`, `gt`, both, or neither for the first page. It fits Drizzle's and Prisma's
   * where objects as it is (`where: { organizationId, id: range.id }`), or `id < $1` and `id > $2` in SQL.
   */
  id: {
    /** Read the ids below this one: the page after it, in a list that has the newest first. */
    lt?: Id;
    /** Read the ids above this one: the page before it, in a list that has the newest first. */
    gt?: Id;
  };
  /** The order to read rows in: the list's own, or its reverse for a page asked with `endingBefore` only. */
  order: ListOrder;
  /** How many rows to read: one more than the page, so `listOf` can tell whether more remain. */
  limit: number;
}

/** Whether a page is read from its end: asked with `endingBefore` and no `startingAfter`. */
const readsBackward = (query: ListQuery<string>) =>
  query.endingBefore !== undefined && query.startingAfter === undefined;

/**
 * Which rows to read for a page of a list ordered by id: the id bounds, the order and the row count. Read
 * them with the store's own filter, and pass them with the same query to `listOf`. `startingAfter` takes the
 * items after that id in the list's order and `endingBefore` the items before it; both together, the items
 * between them. The ids need not belong to a stored item, so a page asked after a deleted item still answers.
 *
 * @see [docs/guides/database.md](https://github.com/getarbol/nube/blob/main/docs/guides/database.md#list-with-listrange-and-listof)
 * @example
 * const range = listRange(query);
 * const rows = await db.query.notes.findMany({
 *   where: { organizationId, id: range.id },
 *   orderBy: { id: range.order },
 *   limit: range.limit,
 * });
 * const page = listOf(rows, query);
 */
export const listRange = <Id extends string>(
  /** What the caller asked, as the handler received it. */
  query: ListQuery<Id>,
  options: ListOrderOptions = {}
): ListRange<Id> => {
  const order = options.order ?? 'desc';
  const id: { lt?: Id; gt?: Id } = {};
  if (query.startingAfter !== undefined) {
    id[order === 'desc' ? 'lt' : 'gt'] = query.startingAfter;
  }
  if (query.endingBefore !== undefined) {
    id[order === 'desc' ? 'gt' : 'lt'] = query.endingBefore;
  }
  const reverse: ListOrder = order === 'desc' ? 'asc' : 'desc';
  const seekOrder = readsBackward(query) ? reverse : order;
  return { id, order: seekOrder, limit: query.limit + 1 };
};

/**
 * The page of a list from the rows read with `listRange(query)`: at most `limit` of them, in the list's
 * order, and whether more remain.
 */
export const listOf = <Item>(
  /** What the store answered to `listRange`: up to one more than the page. */
  rows: readonly Item[],
  /** The same query `listRange` was given. */
  query: ListQuery<string>
): List<Item> => {
  const page = rows.slice(0, query.limit);
  const ordered = readsBackward(query) ? page.toReversed() : page;
  return {
    object: 'list',
    data: ordered,
    hasMore: rows.length > query.limit,
  };
};

/**
 * A page of a list held whole in memory, such as one a provider answers complete: its items ordered by id,
 * newest first unless `order` is `asc`, then cut as `listRange` and `listOf` cut a database list. Ids compare
 * as text, code unit by code unit, the same in every runtime.
 */
export const sliceList = <Item extends { readonly id: string }>(
  /** All the items the caller may see, in any order. */
  held: readonly Item[],
  /** What the caller asked, as the handler received it. */
  query: ListQuery<string>,
  options: ListOrderOptions = {}
): List<Item> => {
  const { id, order, limit } = listRange(query, options);
  const sign = order === 'desc' ? -1 : 1;
  const rows = held
    .filter((row) => (id.lt === undefined || row.id < id.lt) && (id.gt === undefined || row.id > id.gt))
    .toSorted((left, right) => (left.id === right.id ? 0 : sign * (left.id < right.id ? -1 : 1)))
    .slice(0, limit);
  return listOf(rows, query);
};
