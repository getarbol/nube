/**
 * The page a list gives its handler, to spread in the query of its database, and the answer Nube makes of the
 * rows that came.
 */
import type { TSchema } from 'typebox';

import { isPlain, isRecord, ProjectError, refuseMistake } from '../internal/checks';
import type { SchemaKeywords } from './json-schema';
import { isPageKind, listOrder, listPage, listRange } from './pagination';
import type { ListOrder, ListQuery, ListRange } from './pagination';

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

/** What to answer when the rows are not those of a database. */
const ELSEWHERE =
  'For rows of another API, answer its page, { data, hasMore }, or sliceList(rows, input) when it gives all of them.';
/** What to write for each part of a page that the query never took. */
const FORGOTTEN = {
  limit:
    'The handler of a list answered rows and never read its page, so every page would be the same. Spread it in the query: findMany({ ...page, where: { ...page.where, organizationId } }).',
  where:
    'The query of a list replaced page.where, so every page would be the same. Spread it beside your filters: where: { ...page.where, organizationId }.',
  orderBy:
    'The query of a list replaced page.orderBy, which its pages follow. Leave orderBy out. For the oldest first, declare ListQuery(NoteId, {}, { order: "asc" }).',
} as const;

/** What a handler answered, with the `object` of each thing in it that left it out, as a table does. */
const nameObjects = ({ properties, items, anyOf = [] }: SchemaKeywords, held: unknown): unknown => {
  if (Array.isArray(held)) {
    const [one] = [items ?? []].flat();
    return one ? held.map((each) => nameObjects(one, each)) : held;
  }
  if (!isRecord(held) || !isPlain(held)) {
    return held;
  }
  if (!properties) {
    // `Nullable(Site)`: one object or list, or null.
    const [choice, ...others] = anyOf.filter((each) => each.properties ?? each.items);
    return choice && others.length === 0 ? nameObjects(choice, held) : held;
  }
  const fields = Object.entries(held).map(([name, value]) => {
    const field = properties[name];
    return [name, field ? nameObjects(field, value) : value] as const;
  });
  const named: Record<string, unknown> = Object.fromEntries(fields);
  const typeName = properties.object?.const;
  return typeName === undefined || 'object' in held
    ? named
    : { ...('id' in held ? { id: held.id } : {}), object: typeName, ...named };
};

/** A page as its output has it. The `nextPage` of a search says whether it has more, and an empty one is none. */
const completePage = (output: TSchema, answer: object): unknown => {
  const page =
    isPageKind('search_result', output) && 'nextPage' in answer
      ? { hasMore: Boolean(answer.nextPage), ...answer, nextPage: answer.nextPage || null }
      : answer;
  return nameObjects(output as SchemaKeywords, page);
};

/** The page of one call, and what makes its answer of what the handler read. */
interface OpenPage {
  /** None when the operation takes no `ListQuery`. */
  readonly page: Page | undefined;
  /** The answer of a list or a search, of its rows or of a page that leaves out what Nube knows. */
  readonly close: (answer: unknown) => unknown;
}

/** Opens the page a call asks for, when its operation takes a `ListQuery`. */
export const openPage = (
  { input, output }: { input: TSchema; output: TSchema },
  asked: unknown,
): OpenPage => {
  const order = listOrder(input);
  const query = asked as ListQuery;
  const range = order && listRange(query, { order });
  const taken = new Set<string>();
  const page: Page | undefined = range && {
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
  /** The page of the rows that a handler answered alone. */
  const pageRows = (rows: unknown[]): object => {
    refuseMistake(
      isPageKind('search_result', output),
      'The handler of a search answered rows alone, which do not say where the next page starts. Answer searchPage(rows, input) or, for another API, { data, nextPage }.',
    );
    if (!range) {
      throw new ProjectError(
        'The handler of a list answered rows alone, and its input asks for no page. Take ListQuery(NoteId), or answer { data, hasMore }.',
      );
    }
    // No rows say nothing of the query, which a handler may have spared.
    for (const [part, mistake] of rows.length > 0 ? Object.entries(FORGOTTEN) : []) {
      refuseMistake(!taken.has(part), `${mistake} ${ELSEWHERE}`);
    }
    refuseMistake(
      rows.length > range.limit,
      `The handler of a list answered ${rows.length} rows and its page asked for ${range.limit}. Leave limit out of the query: ...page has it. ${ELSEWHERE}`,
    );
    return listPage(rows, query);
  };
  const isPage = isPageKind('list', output) || isPageKind('search_result', output);
  const close = (answer: unknown): unknown => {
    if (!isPage || typeof answer !== 'object' || answer === null) {
      return answer;
    }
    return completePage(output, Array.isArray(answer) ? pageRows(answer) : answer);
  };
  return { page, close };
};
