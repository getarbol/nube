/**
 * How a service turns what one payer shows into its answer: one table with the title of each field in the portal, by the name the answer
 * gives it. It publishes what it holds, and loses nothing that is not in it.
 */
import { Type } from 'typebox';
import type { Static, TObject, TProperties, TSchema, TString, TUnsafe } from 'typebox';

import { Day } from './fields';
import { folded, sharedWords } from './payer-codes';
import { admitsValue } from './typebox';

/** A field of an answer, by where a payer shows it. */
export interface PayerField<Value = unknown> {
  /**
   * The title or the column it has there, whatever its capitals, accents and colons. Several are read as one text, in order:
   * `['Primer nombre', 'Segundo nombre']`.
   */
  readonly title: string | readonly string[];
  /**
   * The code of each word that this payer alone uses, or uses in its own way: `{ REACTIVADA: 'issued' }`. Nube knows those that
   * payers share, whatever their capitals and accents.
   */
  readonly words?: Readonly<Record<string, Value & string>>;
  /** Its value out of the payer's text, when it is no text: `Number`, or `readDay('DD/MM/YYYY')`. */
  readonly read?: (text: string) => unknown;
  /** What this payer means by it, when it is not what the answer says. Of a field with a code, it describes the payer's own words. */
  readonly description?: string;
}
/** A field that only one or two payers have, which goes in `details`. */
export interface PayerDetail extends Omit<PayerField, 'title'> {
  /** The title it has there. None, for what the service works out and gives in `read`, such as the person's other contracts. */
  readonly title?: PayerField['title'];
  /** What it is, for whoever reads the API. */
  readonly description: string;
  /** What it holds, when it is no text. */
  readonly schema?: TSchema;
}
type Details = Readonly<Record<string, PayerDetail>>;

/** The fields that Nube writes, or that the service says of its own. */
type Written = 'object' | 'details' | 'customFields' | 'blankFields' | `payer${string}`;
/** The names an answer has for the payer's own words and codes: `payerStatus`, `payerServiceCode`. */
type OwnNames<Fields extends TProperties> = Extract<keyof Fields, `payer${string}`>;
/**
 * The table of one payer for an answer: each field by its title, by a `PayerField`, or, an object inside, by a table of its own. What
 * only this payer says goes in `details`, each by the name the service gives it.
 */
export type PayerFields<Fields extends TProperties> = {
  readonly [Name in Exclude<keyof Fields, Written>]?: string | PayerField<Static<Fields[Name]>> | PayerTable;
} & Readonly<Partial<Record<OwnNames<Fields>, string | PayerField>>> & {
    /** What only this payer says, each by the name the service gives it. */
    readonly details?: Details;
  };
/** What a table is made of, whatever its answer. */
export interface PayerTable {
  /** The answer it fills. */
  readonly answer: TObject;
  /** Each field, by its name in the answer. */
  readonly fields: Readonly<Record<string, unknown>>;
  /** The answer as this payer gives it, for the `output` of an operation. */
  readonly schema: TSchema;
}

type SchemaOf<Detail extends PayerDetail> = Detail extends { readonly schema: infer Held extends TSchema }
  ? Held
  : TString;
/** What an answer has when a payer's table fills it. */
type Filled<Answer extends TObject, Fields> = Omit<Static<Answer>, 'details'> & {
  /** What only this payer says, each by the name its table gives it. */
  details?: Fields extends { readonly details: infer Named extends Details }
    ? { -readonly [Name in keyof Named]?: Static<SchemaOf<Named[Name]>> }
    : Record<string, unknown>;
};
/** What the service says of its own: what the answer always has and the table does not, and any other field. */
type Own<Answer extends TObject, Fields> = Omit<Static<Answer>, keyof Fields | 'object' | 'details'> &
  Partial<Omit<Filled<Answer, Fields>, 'object'>>;
/** The table of one payer for an answer, as `payerMapping` makes it. */
export interface PayerMapping<Answer extends TObject, Fields> extends PayerTable {
  /** The answer it fills. */
  readonly answer: Answer;
  /** The answer as this payer gives it, for the `output` of an operation. */
  readonly schema: TUnsafe<Filled<Answer, Fields>>;
  /** The answer for what the payer shows, by its titles, with what the service says of its own. */
  readonly read: (
    shown: Readonly<Record<string, unknown>>,
    own: Own<Answer, Fields>
  ) => Filled<Answer, Fields>;
}

type Properties = Readonly<Record<string, TSchema>>;
/** What an answer says, by the name of each field. */
interface Facts {
  [name: string]: unknown;
  details?: object;
}
/** One title of what a payer shows, with its text, or `undefined` when it is blank. */
interface Entry {
  readonly title: string;
  readonly text: string | undefined;
}
type Shown = readonly Entry[];
/** What a table finds, beside its values. */
interface Found {
  readonly taken: Set<Entry>;
  readonly blank: string[];
}

const isTable = (field: unknown): field is PayerTable =>
  typeof field === 'object' && field !== null && 'answer' in field && 'fields' in field;
const fieldOf = (field: unknown): PayerField =>
  typeof field === 'string' ? { title: field } : (field as PayerField);
/** `payerStatus`, of `status`. */
const ownName = (name: string): string => `payer${name.charAt(0).toUpperCase()}${name.slice(1)}`;
const nameOf = (schema: TSchema | undefined): string | undefined =>
  (schema as { $id?: string } | undefined)?.$id;

/** Whether a field has a code of Nube with the payer's own word beside it, as `status` and `payerStatus`. */
const isCoded = (properties: Properties, name: string): boolean =>
  ownName(name) in properties && 'enum' in (properties[name] ?? {});

/** What a payer wrote in a field, as text, or `undefined` when it is blank. A text with no letter and no digit, `-` or a date all in asterisks, says nothing. */
const textOf = (held: unknown): string | undefined => {
  if (held === null || held === undefined) {
    return undefined;
  }
  const text = (typeof held === 'object' ? JSON.stringify(held) : String(held)).trim();
  return /[\p{L}\p{N}]/u.test(text) ? text : undefined;
};

/** What a text says in a field, which the field's schema may refuse. */
const factOf = (schema: TSchema, { words = {}, read }: PayerField | PayerDetail, text: string): unknown => {
  if (read) {
    return read(text);
  }
  const known = [...Object.entries(words), ...sharedWords(nameOf(schema))];
  const [, code] = known.find(([word]) => folded(word) === folded(text)) ?? [];
  if (code !== undefined) {
    return code;
  }
  return nameOf(schema) === 'DocumentNumber' ? text.replaceAll(/[\s.-]/gu, '').toUpperCase() : text;
};

/** One field to read: its name, where its table has it and what it holds. */
interface Reading {
  readonly name: string;
  readonly path: string;
  readonly field: PayerField | PayerDetail;
  readonly schema: TSchema;
  /** Whether the payer's own word goes beside its code. */
  readonly coded: boolean;
}
/** What has a title: the one written just so, or else the first that says the same. */
const entryOf = (shown: Shown, title: string): Entry | undefined =>
  shown.find((entry) => entry.title === title) ??
  shown.find((entry) => folded(entry.title) === folded(title));
/** What is taken has its place in the answer, and the rest goes in `customFields`. */
const take = (entries: Shown, { taken }: Found): void => {
  for (const entry of entries) {
    taken.add(entry);
  }
};
/** What a payer says in one field, and in `found` what became of its titles. */
const readField = ({ name, path, field, schema, coded }: Reading, shown: Shown, found: Found): Facts => {
  const entries = [field.title ?? []].flat().flatMap((title) => entryOf(shown, title) ?? []);
  const text = entries.flatMap((entry) => entry.text ?? []).join(' ');
  if (!text) {
    found.blank.push(...(entries.length > 0 ? [`${path}${name}`] : []));
    take(entries, found);
    return {};
  }
  const fact = factOf(schema, field, text);
  const admitted = admitsValue(schema, fact);
  // A field with the payer's own word beside it always has a code: that of another word, when nobody has mapped it.
  if (coded || admitted) {
    take(entries, found);
  }
  if (coded) {
    return { [name]: admitted ? fact : 'custom', [ownName(name)]: text };
  }
  return admitted ? { [name]: fact } : {};
};

/** Reads the fields of a table out of what the payer shows. */
const readTable = ({ answer, fields }: PayerTable, shown: Shown, found: Found, path = ''): Facts => {
  const facts: Facts = {};
  const { properties } = answer as { properties: Properties };
  for (const [name, field] of Object.entries(fields)) {
    const schema = properties[name];
    if (isTable(field)) {
      const inner = readTable(field, shown, found, `${path}${name}.`);
      Object.assign(facts, Object.keys(inner).length > 0 ? { [name]: inner } : {});
    } else if (name !== 'details' && schema) {
      const coded = isCoded(properties, name);
      Object.assign(facts, readField({ name, path, field: fieldOf(field), schema, coded }, shown, found));
    }
  }
  const details: Facts = {};
  for (const [name, field] of Object.entries((fields['details'] ?? {}) as Details)) {
    const { schema = Type.String() } = field;
    Object.assign(
      details,
      readField({ name, path: `${path}details.`, field, schema, coded: false }, shown, found)
    );
  }
  return Object.keys(details).length > 0 ? { ...facts, details } : facts;
};

/** The answer as one payer gives it: its details by name, and what it means by its own words. */
const schemaOf = (answer: TObject, fields: PayerTable['fields']): TSchema => {
  const { properties } = answer as { properties: Properties };
  const changed: Record<string, TSchema> = {};
  for (const [name, field] of Object.entries(fields)) {
    if (isTable(field)) {
      changed[name] = Type.Optional(field.schema);
    } else if (name !== 'details') {
      const { description } = fieldOf(field);
      const described = isCoded(properties, name) ? ownName(name) : name;
      const schema = properties[described];
      if (description !== undefined && schema) {
        changed[described] = Type.With(schema, { description });
      }
    }
  }
  const details = Object.entries((fields['details'] ?? {}) as Details).map(
    ([name, { schema = Type.String(), description }]) =>
      [name, Type.Optional(Type.With(schema, { description }))] as const
  );
  if (details.length > 0) {
    const { description } = properties['details'] as { description?: string };
    changed['details'] = Type.Optional(
      Type.Object(Object.fromEntries(details), {
        additionalProperties: false,
        ...(description === undefined ? {} : { description }),
      })
    );
  }
  return Type.With(answer, { properties: { ...properties, ...changed } } as object);
};

/**
 * The table of one payer: `payerMapping(Affiliation, { status: 'Estado', category: 'Categoría' })`, each field of the answer by the title
 * it has where the payer shows it. `read` gives the answer, and `schema` is what the operation publishes.
 *
 * - **A word is a code.** Nube knows the words that payers share, such as `COTIZANTE`, and `words` adds the payer's own. The word itself
 *   goes beside it, in `payerStatus`. One that nobody has mapped has the code `custom`, so it is never taken for another.
 * - **Nothing is lost.** A title that is not in the table, or a value that is not what the field holds, is in `customFields` as it came.
 * - **Nothing is null.** A field left blank is named in `blankFields`.
 *
 * @see [docs/guides/fhir.md](https://github.com/getarbol/nube/blob/main/docs/guides/fhir.md#map-a-payer)
 */
export const payerMapping = <Answer extends TObject, const Fields extends PayerFields<Answer['properties']>>(
  /** What it answers: `Affiliation`, `Authorization`, `AuthorizedService`, `PatientSummary`, or an object of yours. */
  answer: Answer,
  /** Each field, by its name in the answer. */
  fields: Fields
): PayerMapping<Answer, Fields> => {
  const table: PayerTable = { answer, fields, schema: schemaOf(answer, fields) };
  const { properties } = answer as { properties: Properties };
  const readShown = (shown: Readonly<Record<string, unknown>>, own: Facts): Facts => {
    const entries: Shown = Object.entries(shown).map(([title, held]) => ({ title, text: textOf(held) }));
    const found: Found = { taken: new Set(), blank: [] };
    const facts = readTable(table, entries, found);
    const rest = entries.filter((entry) => !found.taken.has(entry));
    const customFields = rest.flatMap(({ title, text }) => (text === undefined ? [] : [[title, text]]));
    const blankFields = [
      ...found.blank,
      ...rest.flatMap(({ title, text }) => (text === undefined ? [title] : [])),
    ];
    const details = { ...facts.details, ...own.details };
    const { const: kind } = (properties['object'] ?? {}) as { const?: string };
    const said: Facts = {
      ...(kind === undefined ? {} : { object: kind }),
      ...('status' in fields ? { status: 'not_reported' } : {}),
      ...facts,
      ...(customFields.length > 0 ? { customFields: Object.fromEntries(customFields) } : {}),
      ...(blankFields.length > 0 ? { blankFields } : {}),
      ...own,
      ...(Object.keys(details).length > 0 ? { details } : {}),
    };
    // In the order the answer publishes, whatever the payer's.
    return Object.fromEntries(
      Object.keys(properties).flatMap((name) => (said[name] === undefined ? [] : [[name, said[name]]]))
    );
  };
  return { ...table, read: readShown } as unknown as PayerMapping<Answer, Fields>;
};

/** The order in which a payer writes a day. */
type DayOrder = 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY/MM/DD';
/**
 * Reads the days that a payer writes in one order, with `/`, `-` or `.` between: `readDay('DD/MM/YYYY')('21-03-1985')` is `1985-03-21`. A
 * time of midnight after it says nothing, and any other text stays as it is.
 */
export const readDay =
  (order: DayOrder) =>
  (text: string): string => {
    const [day, time = ''] = text.split(/[ T](.*)/su);
    const parts = day?.split(/[-/.]/u) ?? [];
    const [year = '', month = '', date = ''] = ['YYYY', 'MM', 'DD'].map(
      (part) => parts[order.split('/').indexOf(part)]
    );
    const iso = `${year}-${month.padStart(2, '0')}-${date.padStart(2, '0')}`;
    return parts.length === 3 && /^(?:00:00(?::00(?:\.0+)?)?)?$/u.test(time) && admitsValue(Day, iso)
      ? iso
      : text;
  };
