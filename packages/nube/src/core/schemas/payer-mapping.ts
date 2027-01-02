/**
 * Turns what one payer shows into the answer every payer shares: one table, each field by its title in the
 * portal.
 */
import { Type } from 'typebox';
import type { TArray, TObject, TProperties, TSchema, TString, TUnsafe } from 'typebox';

import { compactNumber } from './documents';
import type { StaticDecode } from './json-schema';
import { fromNube, isFromNube } from './named';
import { readName, readState } from './names';
import { folded, sharedWords } from './payer-codes';
import { admitsValue, inJson } from './typebox';

/** A field of an answer, by where a payer shows it. */
export interface PayerField<Value = unknown> {
  /**
   * Its title or column, whatever the capitals and accents. Several are joined: `['Primer nombre', 'Segundo
   * nombre']`.
   */
  readonly title: string | readonly string[];
  /** The code of each word that this payer alone uses: `{ REACTIVADA: 'issued' }`. Nube knows the shared ones. */
  readonly words?: Readonly<Record<string, Value & string>>;
  /** Its value, when it is no text: `Number`, `readDay('DD/MM/YYYY')`. */
  readonly read?: (text: string) => unknown;
  /** What this payer means by it, when it is not what the answer says. */
  readonly description?: string;
}
/** A field that only one or two payers have, which goes in `details`. */
export interface PayerDetail extends Omit<PayerField, 'title'> {
  /** Its title. None for what the service works out itself. */
  readonly title?: PayerField['title'];
  /** What it is, for whoever reads the API. */
  readonly description: string;
  /** What it holds, when it is no text. */
  readonly schema?: TSchema;
}
type Details = Readonly<Record<string, PayerDetail>>;

/** The fields that Nube writes, or that the service says of its own. */
type Written = 'object' | 'details' | 'customFields' | 'blankFields' | `payer${string}`;
type OwnNames<Fields extends TProperties> = Extract<keyof Fields, `payer${string}`>;
/**
 * The table of one payer: each field by its title, by a `PayerField` or, an object inside, by a table of its
 * own. A list, such as `services`, takes the table of its items, which says what each has.
 */
export type PayerFields<Fields extends TProperties> = {
  readonly [Name in Exclude<keyof Fields, Written>]?:
    | string
    | PayerField<StaticDecode<Fields[Name]>>
    | PayerTable;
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

type DetailSchema<Detail extends PayerDetail> = Detail extends { readonly schema: infer Held extends TSchema }
  ? Held
  : TString;
/** What an answer has when a payer's table fills it. */
type Filled<Answer extends TObject, Fields> = Omit<StaticDecode<Answer>, 'details'> & {
  /** What only this payer says, each by the name its table gives it. */
  details?: Fields extends { readonly details: infer Named extends Details }
    ? { -readonly [Name in keyof Named]?: StaticDecode<DetailSchema<Named[Name]>> }
    : Record<string, unknown>;
};
/** The lists whose items have a table of their own: the service reads each row with it and gives them. */
type Lists<Answer extends TObject, Fields> = {
  [Name in keyof Fields & keyof Answer['properties']]: Answer['properties'][Name] extends TArray
    ? Fields[Name] extends PayerTable
      ? Name
      : never
    : never;
}[keyof Fields & keyof Answer['properties']];
/** What the service says of its own: what the answer always has and the table does not, and any other field. */
type Own<Answer extends TObject, Fields> = Omit<
  StaticDecode<Answer>,
  Exclude<keyof Fields, Lists<Answer, Fields>> | 'object' | 'details'
> &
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
    own: Own<Answer, Fields>,
  ) => Filled<Answer, Fields>;
}

type Properties = Readonly<Record<string, TSchema>>;
type Facts = Readonly<Record<string, unknown>>;
/** One title of what a payer shows, with its text, or `undefined` when it is blank. */
interface Entry {
  readonly title: string;
  readonly text: string | undefined;
}
/** What was found: the facts, the titles they came from and the fields left blank. */
interface Found {
  readonly facts: Facts;
  readonly taken: readonly Entry[];
  readonly blank: readonly string[];
}
type FindEntry = (title: string) => Entry | undefined;
type Reader = (findEntry: FindEntry) => Found;

const isTable = (field: unknown): field is PayerTable =>
  typeof field === 'object' && field !== null && 'answer' in field && 'fields' in field;
const toPayerField = (field: unknown): PayerField =>
  typeof field === 'string' ? { title: field } : (field as PayerField);
/** How a name is read when the table does not say it, by the answer that has it. */
const NAME_READERS: Readonly<Record<string, Readonly<Record<string, (text: string) => string>>>> = {
  PatientSummary: { givenName: readName, familyName: readName, fullName: readName },
  PostalAddress: { city: readName, state: readState },
};
const listDetails = (fields: PayerTable['fields']) => Object.entries((fields.details ?? {}) as Details);
/** `payerStatus`, of `status`. */
const ownName = (name: string): string => `payer${name.charAt(0).toUpperCase()}${name.slice(1)}`;
const readSchemaId = (schema: TSchema): string | undefined => (schema as { $id?: string }).$id;
/** Whether a field has a code of Nube with the payer's own word beside it, as `status` and `payerStatus`. */
const isCoded = (properties: Properties, name: string): boolean =>
  ownName(name) in properties && 'enum' in (properties[name] ?? {});

/** The codes that say all that the payer's word says, which goes beside them only when they are `custom`. */
const PLAIN_CODES = new Set(['documentType', 'sex']);

/** What a payer wrote, as text, or `undefined` for a blank: a `-` or a row of asterisks says nothing. */
const readText = (held: unknown): string | undefined => {
  const text = (typeof held === 'string' ? held : JSON.stringify(held ?? '')).trim();
  return /[\p{L}\p{N}]/v.test(text) ? text : undefined;
};

const joined = (parts: readonly Found[]): Found => ({
  facts: Object.fromEntries(parts.flatMap(({ facts }) => Object.entries(facts))),
  taken: parts.flatMap(({ taken }) => taken),
  blank: parts.flatMap(({ blank }) => blank),
});
/** What was found, under one name of the answer. */
const under = (name: string, { facts, ...found }: Found): Found => ({
  ...found,
  facts: Object.keys(facts).length > 0 ? { [name]: facts } : {},
});

/** How the text of a field becomes its value. */
const valueReader = (schema: TSchema, { words = {}, read }: PayerField | PayerDetail) => {
  if (read) {
    return read;
  }
  const codes = new Map(
    [...sharedWords(readSchemaId(schema)), ...Object.entries(words)].map(([word, code]) => [
      folded(word),
      code,
    ]),
  );
  const plain = (text: string) => (readSchemaId(schema) === 'DocumentNumber' ? compactNumber(text) : text);
  return (text: string): unknown => codes.get(folded(text)) ?? plain(text);
};

/** One field: its name, the path a blank one is named by, and whether the payer's word goes beside its code. */
interface Place {
  readonly name: string;
  readonly path: string;
  readonly coded?: boolean;
}
const fieldReader = (
  { name, path, coded = false }: Place,
  schema: TSchema,
  field: PayerField | PayerDetail,
): Reader => {
  const titles = [field.title ?? []].flat();
  const readShownValue = valueReader(schema, field);
  return (findEntry) => {
    const entries = titles.flatMap((title) => findEntry(title) ?? []);
    const text = entries.flatMap((entry) => entry.text ?? []).join(' ');
    if (!text) {
      return { facts: {}, taken: entries, blank: entries.length > 0 ? [`${path}${name}`] : [] };
    }
    const fact = readShownValue(text);
    const admitted = fact !== undefined && admitsValue(schema, inJson(schema, fact));
    if (coded) {
      const code = admitted ? fact : 'custom';
      const isSaid = PLAIN_CODES.has(name) && code !== 'custom';
      const facts = { [name]: code, ...(isSaid ? {} : { [ownName(name)]: text }) };
      return { facts, taken: entries, blank: [] };
    }
    return { facts: admitted ? { [name]: fact } : {}, taken: admitted ? entries : [], blank: [] };
  };
};

const tableReader = ({ answer, fields }: Pick<PayerTable, 'answer' | 'fields'>, path = ''): Reader => {
  const { properties } = answer as { properties: Properties };
  const nameReaders = NAME_READERS[readSchemaId(answer) ?? ''] ?? {};
  const own = Object.entries(fields).flatMap(([name, field]): Reader[] => {
    const schema = properties[name];
    if (isTable(field)) {
      if (schema && Type.IsArray(schema)) {
        // Its rows are not among these titles: the service reads each with the same table and gives them.
        return [];
      }
      const inner = tableReader(field, `${path}${name}.`);
      return [(findEntry) => under(name, inner(findEntry))];
    }
    return name === 'details' || !schema
      ? []
      : [
          fieldReader({ name, path, coded: isCoded(properties, name) }, schema, {
            ...(nameReaders[name] ? { read: nameReaders[name] } : {}),
            ...toPayerField(field),
          }),
        ];
  });
  const details = listDetails(fields).map(([name, detail]) =>
    fieldReader({ name, path: `${path}details.` }, detail.schema ?? Type.String(), detail),
  );
  return (findEntry) =>
    joined([
      ...own.map((part) => part(findEntry)),
      under('details', joined(details.map((part) => part(findEntry)))),
    ]);
};

/**
 * The answer as one payer gives it: one object, with the fields every payer shares and what is only this
 * payer's.
 */
const createPayerSchema = (answer: TObject, fields: PayerTable['fields']): TSchema => {
  const { properties } = answer as { properties: Properties };
  const changed = Object.entries(fields).flatMap(([name, field]): [string, TSchema][] => {
    if (isTable(field)) {
      if (field.schema === field.answer) {
        return [];
      }
      const list = properties[name];
      return list && Type.IsArray(list)
        ? [[name, Type.With(list, { items: field.schema })]]
        : [[name, Type.Optional(field.schema)]];
    }
    const { description } = toPayerField(field);
    const described = isCoded(properties, name) ? ownName(name) : name;
    const schema = properties[described];
    return name === 'details' || description === undefined || !schema
      ? []
      : [[described, Type.With(schema, { description })]];
  });
  const details = listDetails(fields).map(([name, { schema = Type.String(), description }]) => [
    name,
    Type.Optional(Type.With(schema, { description })),
  ]);
  const own = Object.fromEntries([
    ...changed,
    ...(details.length > 0
      ? [
          [
            'details',
            Type.Optional(
              Type.Object(Object.fromEntries(details), {
                additionalProperties: false,
                description: 'What only this payer says.',
              }),
            ),
          ],
        ]
      : []),
  ]) as TProperties;
  // Without the shared name: with fields of its own it is no longer the schema every payer has.
  const { additionalProperties, description } = answer as {
    additionalProperties?: boolean;
    description?: string;
  };
  if (Object.keys(own).length === 0) {
    return answer;
  }
  const schema = Type.Object(
    { ...answer.properties, ...own },
    { additionalProperties: additionalProperties ?? false, description: description ?? '' },
  );
  return isFromNube(answer) ? fromNube(schema) : schema;
};

/** Each title once, by how it is written or, failing that, by what it says. */
const entriesBy = (entries: readonly Entry[]): FindEntry => {
  const exact = new Map(entries.map((entry) => [entry.title, entry]));
  const alike = new Map(entries.toReversed().map((entry) => [folded(entry.title), entry]));
  return (title) => exact.get(title) ?? alike.get(folded(title));
};

/**
 * The table of one payer: where its portal shows each field. A word nobody mapped is `custom`, a title nobody
 * mapped is in `customFields`, and a field left blank is named in `blankFields`.
 *
 * @see [docs/guides/payers.md](https://github.com/getarbol/nube/blob/main/docs/guides/payers.md)
 */
export const payerMapping = <Answer extends TObject, const Fields extends PayerFields<Answer['properties']>>(
  /**
   * What it answers: `Affiliation`, `Authorization`, `AuthorizedService`, `PatientSummary`, or an object of
   * yours.
   */
  answer: Answer,
  /** Each field, by its name in the answer. */
  fields: Fields,
): PayerMapping<Answer, Fields> => {
  const { properties } = answer as { properties: Properties };
  const { const: kind } = (properties.object ?? {}) as { const?: string };
  const always = {
    ...(kind === undefined ? {} : { object: kind }),
    ...('status' in fields ? { status: 'not_reported' } : {}),
  };
  let reader: Reader | undefined;
  const readShown = (shown: Readonly<Record<string, unknown>>, own: Facts): Facts => {
    reader ??= tableReader({ answer, fields });
    const entries = Object.entries(shown).map(([title, held]) => ({ title, text: readText(held) }));
    const { facts, taken, blank } = reader(entriesBy(entries));
    const placed = new Set(taken);
    const rest = entries.filter((entry) => !placed.has(entry));
    const customFields = Object.fromEntries(
      rest.flatMap(({ title, text }) => (text === undefined ? [] : [[title, text]])),
    );
    const blankFields = [...blank, ...rest.flatMap(({ title, text }) => (text === undefined ? [title] : []))];
    const details = { ...(facts.details as object), ...(own.details as object) };
    const said: Facts = {
      ...always,
      ...facts,
      ...(Object.keys(customFields).length > 0 ? { customFields } : {}),
      ...(blankFields.length > 0 ? { blankFields } : {}),
      ...own,
      ...(Object.keys(details).length > 0 ? { details } : {}),
    };
    // In the order the answer publishes, whatever the payer's.
    return Object.fromEntries(
      Object.keys(properties).flatMap((name) => (said[name] === undefined ? [] : [[name, said[name]]])),
    );
  };
  return {
    answer,
    fields,
    schema: createPayerSchema(answer, fields),
    read: readShown,
  } as unknown as PayerMapping<Answer, Fields>;
};
