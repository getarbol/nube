/**
 * The page a list gives its handler, to spread in the query of its database, and the answer Nube makes of the
 * rows that came.
 */
import type { TSchema } from 'typebox';

import { isRecord, refuseMistake } from '../internal/checks';
import type { SchemaKeywords } from './json-schema';
import { isPageKind, listOrder, listPage, listRange } from './pagination';
import type { List, ListOrder, ListQuery, ListRange } from './pagination';

/**
 * Which rows a page reads, as the query of a database takes it: spread it, and its `where` beside your
 * filters. The handler answers the rows, and Nube the page.
 *
 * @example
 *   export const listNotes = ({ auth, db }: Context, page: Page<NoteId>) =>
 *     db.query.notes.findMany({
 *       ...page,
 *       columns: { id: true, title: true },
 *       where: { ...page.where, organizationId: auth.organizationId },
 *     });
 *
 * @see [docs/guides/database.md](https://github.com/getarbol/nube/blob/main/docs/guides/database.md#list)
 */
export interface Page<Id extends string = string> {
  /** The ids of this page, `{ id: { lt: 'note_…' } }`: what goes beside your own filters. */
  readonly where: {
    /** Below one id, above another, both, or neither for the first page. */
    readonly id: ListRange<Id>['id'];
  };
  /** The order to read in: the list's own, or its reverse for a page asked with `endingBefore`. */
  readonly orderBy: {
    /** `desc` reads the newest first. */
    readonly id: ListOrder;
  };
  /** How many rows to read: one more than the page holds, which says whether more remain. */
  readonly limit: number;
}

/** What to write for each part of a page that the query never took. */
const FORGOTTEN = {
  limit:
    'The handler of a list answered rows and never read its page, so every page would be the same. Spread it in the query, findMany({ ...page, where: { ...page.where, organizationId } }), or answer sliceList(rows, input) for a list held in memory.',
  where:
    'The query of a list replaced page.where, so every page would be the same. Spread it beside your filters: where: { ...page.where, organizationId }.',
  orderBy:
    'The query of a list replaced page.orderBy, which its pages follow. Leave orderBy out. For the oldest first, declare ListQuery(NoteId, {}, { order: "asc" }).',
} as const;

/**
 * The fields of a row in the order of its schema, with the `object` of each thing in it, which no table
 * stores.
 */
const nameRow = ({ properties, items, anyOf = [] }: SchemaKeywords, held: unknown): unknown => {
  if (Array.isArray(held)) {
    const [one] = [items ?? []].flat();
    return one ? held.map((each) => nameRow(one, each)) : held;
  }
  if (!isRecord(held)) {
    return held;
  }
  if (!properties) {
    // `Nullable(Site)`: one object or list, or null.
    const [choice, ...others] = anyOf.filter((each) => each.properties ?? each.items);
    return choice && others.length === 0 ? nameRow(choice, held) : held;
  }
  const named = Object.entries(properties).flatMap(([name, field]): [string, unknown][] => {
    if (name in held) {
      return [[name, nameRow(field, held[name])]];
    }
    return name === 'object' && field.const !== undefined ? [[name, field.const]] : [];
  });
  // What the schema does not declare stays, for the check of the answer to refuse.
  return Object.fromEntries([...named, ...Object.entries(held).filter(([name]) => !(name in properties))]);
};

/** The page of one call, and what makes its answer of the rows. */
interface OpenPage {
  readonly page: Page;
  /** The answer of a handler: a page of the rows it read, or what it answered when that is no list of rows. */
  readonly close: (answer: unknown) => unknown;
}

/** Opens the page a call asks for, or none when the operation takes no `ListQuery`. */
export const openPage = (
  { input, output }: { input: TSchema; output: TSchema },
  asked: unknown,
): OpenPage | undefined => {
  const order = listOrder(input);
  if (!order) {
    return undefined;
  }
  const query = asked as ListQuery;
  const range = listRange(query, { order });
  const taken = new Set<string>();
  const page: Page = {
    where: {
      get id() {
        taken.add('where');
        return range.id;
      },
    },
    orderBy: {
      get id() {
        taken.add('orderBy');
        return range.order;
      },
    },
    get limit() {
      taken.add('limit');
      return range.limit;
    },
  };
  const close = (answer: unknown): unknown => {
    if (!Array.isArray(answer) || !isPageKind('list', output)) {
      return answer;
    }
    // No rows say nothing of the query, which a handler may have spared.
    for (const [part, mistake] of answer.length > 0 ? Object.entries(FORGOTTEN) : []) {
      refuseMistake(!taken.has(part), mistake);
    }
    refuseMistake(
      answer.length > range.limit,
      `The handler of a list answered ${answer.length} rows and its page asked for ${range.limit}. Leave limit out of the query: ...page has it.`,
    );
    const { data } = (output as SchemaKeywords).properties ?? {};
    const rows = data ? (nameRow(data, answer) as unknown[]) : answer;
    return listPage(rows, query) satisfies List<unknown>;
  };
  return { page, close };
};
