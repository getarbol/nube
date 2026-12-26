/**
 * How a service turns the words of one payer into its answer: a table of the statuses it knows, and a table of the fields it names.
 * Both publish what they hold, and neither loses a word that is not in them.
 */
import { Type } from 'typebox';
import type { Static, TNull, TObject, TSchema, TString, TUnion } from 'typebox';

import { Nullable } from './fields';
import { admitsValue } from './typebox';

/** A word as it is compared: a portal changes its capitals, its accents and its spaces, and says the same. */
const folded = (word: string): string =>
  word.normalize('NFD').replaceAll(/\p{M}/gu, '').replaceAll(/\s+/gu, ' ').trim().toUpperCase();

/** What a payer means by one of its words. */
export interface PayerStatusWord<Status extends string> {
  /** The status it is; `null` when the word does not settle it. */
  readonly status: Status | null;
  /** What it means, for whoever reads the API: published in the description of `payerStatus`. */
  readonly meaning: string;
}

/**
 * The statuses of one payer, each in its own words with what it means. `read` answers `status` and `payerStatus` for a word, whatever
 * its capitals and accents. One that is not in the table has `status: null` and keeps its text, so nobody takes it for another.
 */
export const payerStatuses = <const Status extends string>(
  /** Each word the payer writes, such as `GENERADA`. */
  words: Readonly<Record<string, PayerStatusWord<Status>>>
) => {
  const known = new Map(Object.entries(words).map(([word, { status }]) => [folded(word), status]));
  const meanings = Object.entries(words).map(([word, { meaning }]) => `${word}: ${meaning}`);
  return {
    /** The schema of `payerStatus`, with every word and what it means. */
    schema: Nullable(
      Type.String({
        description: [
          "The status in the payer's own words.",
          ...meanings,
          'Any other word is one this service does not know yet, and then `status` is null.',
        ].join(' '),
      })
    ),
    /** Whether the table has the word. Log one that is not there, so that somebody adds it. */
    has: (word: string): boolean => known.has(folded(word)),
    /** The two fields of the answer for what the payer wrote. */
    read: (word: string | null | undefined): { status: Status | null; payerStatus: string | null } => {
      const payerStatus = word?.trim() || null;
      return { status: (payerStatus && known.get(folded(payerStatus))) || null, payerStatus };
    },
  };
};

/** How a service names one field of a payer. */
export interface PayerField {
  /** The title or the column it has where the payer shows it. */
  readonly title: string;
  /** What it is, for whoever reads the API. */
  readonly description: string;
  /** What it holds, when it is no text. */
  readonly schema?: TSchema;
  /** Its value out of the payer's text, when it is no text. */
  readonly read?: (text: string) => unknown;
}
/** The schema of one field: its own, or text. */
type SchemaOf<Field extends PayerField> = Field extends { readonly schema: infer Own extends TSchema }
  ? Own
  : TString;
/** The schema of the fields a service names: each always there, and null when the payer leaves it blank. */
type DetailsOf<Fields extends Readonly<Record<string, PayerField>>> = TObject<{
  -readonly [Name in keyof Fields]: TUnion<[SchemaOf<Fields[Name]>, TNull]>;
}>;

/** What a payer wrote in a field, as text; null when it is blank. */
const textOf = (value: unknown): string | null => {
  if (value === null || value === undefined) {
    return null;
  }
  return (typeof value === 'object' ? JSON.stringify(value) : String(value)).trim() || null;
};

/**
 * The fields that only one payer has, each with the name the service gives it. `schema` is the `details` of its answer. `read`
 * answers `details` and `otherFields` for what the payer showed: every field once, a blank one as null, and one that is not in the
 * table, or whose value is not what the table says, as it came and under its own title.
 */
export const payerFields = <const Fields extends Readonly<Record<string, PayerField>>>(
  /** Each field by the name the service gives it. */
  fields: Fields
) => {
  const named = Object.entries<PayerField>(fields).map(([name, field]) => ({
    name,
    title: field.title,
    schema: Nullable(Type.With(field.schema ?? Type.String(), { description: field.description })),
    read: field.read ?? ((text: string): unknown => text),
  }));
  const schema = Type.Object(Object.fromEntries(named.map((field) => [field.name, field.schema])), {
    additionalProperties: false,
    description: 'What else this payer says; null when it leaves it blank.',
  }) as unknown as DetailsOf<Fields>;
  return {
    /** The schema of `details`, with each field and what it is. */
    schema,
    /** What the payer showed, by its titles. `answered` are the titles that already have a field of the answer. */
    read: (
      shown: Readonly<Record<string, unknown>>,
      answered: readonly string[] = []
    ): { details: Static<DetailsOf<Fields>>; otherFields: Record<string, string | null> } => {
      const texts = new Map(Object.entries(shown).map(([title, held]) => [title, textOf(held)]));
      const known = new Set([...answered, ...named.map(({ title }) => title)]);
      const unread = new Set<string>();
      const details = named.map((field): [string, unknown] => {
        const text = texts.get(field.title) ?? null;
        const detail = text === null ? null : field.read(text);
        if (admitsValue(field.schema, detail)) {
          return [field.name, detail];
        }
        unread.add(field.title);
        return [field.name, null];
      });
      return {
        details: Object.fromEntries(details) as Static<DetailsOf<Fields>>,
        otherFields: Object.fromEntries(
          [...texts].filter(([title]) => !known.has(title) || unread.has(title))
        ),
      };
    },
  };
};
