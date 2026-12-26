/**
 * What another system answered about something it was asked for, such as the affiliation an insurer's portal shows: what it means,
 * in one shape for every system, beside everything the system showed, in its own words.
 */
import { Type } from 'typebox';
import type { Static, TSchema } from 'typebox';

import { Nullable, Timestamp } from './fields';
import { namedAfter } from './pagination';
import type { SchemaName } from './pagination';

/** The most of anything an answer holds, far above what a page of another system shows of one person. */
const MOST = 1000;

const shown = (description: string) => Nullable(Type.String({ description }));

/** One field another system showed, with its own label, named `ReportedField`. */
export const ReportedField = Type.Object(
  {
    section: shown('The title of the part of the page or answer it is in; null when that has none.'),
    label: shown('Its name, as the other system writes it; null for a text that has none.'),
    value: shown('What the other system shows; null when it leaves it blank.'),
  },
  {
    $id: 'ReportedField',
    additionalProperties: false,
    description: 'One field another system showed, in its own words.',
  }
);
/** One field another system showed, with its own label. */
export type ReportedField = Static<typeof ReportedField>;

/** One table another system showed, with its own titles, named `ReportedTable`. */
export const ReportedTable = Type.Object(
  {
    section: shown(
      'The title of the table, or of the part of the page or answer it is in; null when it has none.'
    ),
    columns: Type.Array(shown('The title of a column; null when it has none.'), {
      maxItems: MOST,
      description: 'The titles of its columns, in order.',
    }),
    rows: Type.Array(Type.Array(shown('The text of a cell; null when it is blank.'), { maxItems: MOST }), {
      maxItems: MOST,
      description: 'Its rows, each with one text for each column.',
    }),
  },
  {
    $id: 'ReportedTable',
    additionalProperties: false,
    description: 'One table another system showed, in its own words.',
  }
);
/** One table another system showed, with its own titles. */
export type ReportedTable = Static<typeof ReportedTable>;

const lookupFields = <Item extends TSchema>(item: Item) => ({
  object: Type.Literal('lookup', { description: 'Always "lookup".' }),
  result: Type.Union([Type.Literal('found'), Type.Literal('not_found'), Type.Literal('unclear')], {
    description:
      'found: `data` has what was asked for. not_found: the other system says it has none, which says nothing of any other system. unclear: it answered, and its answer does not settle it, such as several people for one document.',
  }),
  data: Type.Array(item, {
    maxItems: MOST,
    description: 'What it found, in the order the other system gives it.',
  }),
  hasMore: Type.Boolean({ description: 'Whether the other system has more than `data` holds.' }),
  checkedAt: Type.With(Timestamp, { description: 'When the other system answered.' }),
  notices: Type.Array(Type.String(), { maxItems: MOST, description: 'What it warns of, in its own words.' }),
  reportedFields: Type.Array(ReportedField, {
    maxItems: MOST,
    description: 'Every field it showed, in its own words, whether or not `data` has it too.',
  }),
  reportedTables: Type.Array(ReportedTable, {
    maxItems: MOST,
    description: 'Every table it showed, in its own words, whether or not `data` has it too.',
  }),
});

/** The TypeBox type of a `Lookup` of `Item`: always named, so `$id` is set. */
export type TLookup<Item extends TSchema> = ReturnType<
  typeof Type.Object<ReturnType<typeof lookupFields<Item>>>
> & {
  /** The name OpenAPI gives it, `AffiliationLookup`. */
  readonly $id: string;
};
/** What another system answered, as a handler returns it. */
export interface Lookup<Item> {
  /** Always `lookup`, the discriminator of the answer of another system. */
  object: 'lookup';
  /**
   * Whether it found it. `not_found` is what this system says, and nothing of any other. `unclear` is an answer that does not
   * settle it. A system that did not answer is an error, `UPSTREAM_UNAVAILABLE`, and never one of these.
   */
  result: 'found' | 'not_found' | 'unclear';
  /** What it found, in the order the other system gives it. */
  data: Item[];
  /** Whether the other system has more than `data` holds. */
  hasMore: boolean;
  /** When the other system answered. */
  checkedAt: string;
  /** What it warns of, in its own words. */
  notices: string[];
  /** Every field it showed, in its own words, whether or not `data` has it too. */
  reportedFields: ReportedField[];
  /** Every table it showed, in its own words, whether or not `data` has it too. */
  reportedTables: ReportedTable[];
}

/**
 * The output of an operation that asks another system for an `item`, named `<Item>Lookup` after the item's `$id`
 * (`Affiliation` gives `AffiliationLookup`), or by `$id` when given. `result` and `data` say what the answer means, the same way
 * for every system; `reportedFields` and `reportedTables` keep all of it, in its own words.
 *
 * @see [docs/guides/fhir.md](https://github.com/getarbol/nube/blob/main/docs/guides/fhir.md#ask-an-insurer)
 * @example
 * const output = Lookup(Affiliation); // AffiliationLookup
 */
export const Lookup = <Item extends TSchema>(
  /** The schema of what is asked for, which has a name of its own. */
  item: Item,
  options: SchemaName = {}
): TLookup<Item> =>
  Type.Object(lookupFields(item), {
    $id: namedAfter(item, 'Lookup', options),
    additionalProperties: false,
  }) as TLookup<Item>;
