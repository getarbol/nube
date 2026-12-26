/**
 * Lists, as Stripe's: `limit`, `startingAfter` and `endingBefore`, and `{ object: 'list', data, hasMore }`, newest
 * first.
 *
 * `ListQuery` and `List` are the input and the output. `listRange` and `listOf` read a database; `sliceList` cuts
 * what is in memory.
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
const LIST_ID = /^[A-Z][A-Za-z0-9]{0,127}$/;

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

/** A list's `limit`: 1 to `maximum` (100), `default` (10) when the caller sends none. */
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
export type ListIdSchema<Id> = Id extends IdKind<string, infer Text> ? IdKind<string, Text>['schema'] : Id;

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
 * The input of a list: `limit`, `startingAfter`, `endingBefore` and its own filters. `id` is the kind of id of its
 * items. Filters that depend on each other are an object of yours, whose rule is kept: `ListQuery(VisitId, ColombianDocument)`.
 *
 * @see [docs/guides/database.md](https://github.com/getarbol/nube/blob/main/docs/guides/database.md#list-with-listrange-and-listof)
 * @example
 * const input = ListQuery(NoteId, { status: t.Optional(NoteStatus) }, { maximum: 20 });
 */
export const ListQuery = <
  Id extends IdKind<string, string> | TSchema,
  Filters extends TProperties = Record<never, never>,
>(
  /** What `defineId` made for the items. */
  id: Id,
  /** The list's own query fields, each optional, or an object that has them. */
  filters?: Filters | TObject<Filters>,
  /** The bounds of `limit`. */
  options: ListLimitOptions = {}
): TListQuery<ListIdSchema<Id> & TSchema, Filters> => {
  const whole = filters && Type.IsObject(filters) ? filters : undefined;
  const fields = (whole ? whole.properties : filters) as Filters | undefined;
  const taken = LIST_FIELDS.find((field) => Object.hasOwn(fields ?? {}, field));
  refuse(taken !== undefined, `ListQuery: "${taken}" is a list field. Name the filter for what it filters.`);
  const schema: TSchema = 'prefix' in id && 'schema' in id ? id.schema : (id as TSchema);
  let query: TSchema = Type.Object(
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
      ...fields,
    },
    { additionalProperties: false }
  );
  for (const { check, error } of whole && Type.IsRefine(whole) ? whole['~refine'] : []) {
    query = Type.Refine(query, check, error);
  }
  return query as TListQuery<ListIdSchema<Id> & TSchema, Filters>;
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

/**
 * The output of a list, named after its item: `List(Note)` is `NoteList`. An item with no `$id` needs one here.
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
  const itemId = (item as { $id?: unknown }).$id;
  const name = options.$id ?? (typeof itemId === 'string' ? `${itemId}List` : '');
  refuse(
    !LIST_ID.test(name),
    name
      ? `List "${name}" needs a PascalCase schema name, such as NoteList.`
      : 'List: name the item with a $id, such as t.Object({ … }, { $id: "Note" }), or pass { $id: "NoteList" }.'
  );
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
 * Which rows to read for a page: the bounds of the id, the order and how many. Pass them, with the same query, to
 * `listOf`.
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

/** A page of a list held whole in memory: ordered by id, newest first unless `order` is `asc`. */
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
