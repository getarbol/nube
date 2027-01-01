import { Type } from 'typebox';
import type { StaticDecode, TRecord, TSchema, TString } from 'typebox';

import { refuse } from '../internal/checks';
import { readMap } from './bundle';
import type { Day, Timestamp } from './dates';
/**
 * The language of a search: `status:'open' AND createdAt>='2026-01-31'`. It reads a text into conditions,
 * each checked by the schema of its field, so a handler never sees the text and no text becomes SQL.
 */
import { schemaPattern } from './json-schema';
import { admitsValue } from './typebox';
import { decodeInput } from './validation';

/**
 * What a search field that finds words inside a text takes, by `~`: 3 characters at least. It names no text
 * of its own.
 */
export const SearchText = Type.String({ $id: 'SearchText', minLength: 3, maxLength: 200 }) as TString & {
  /** What tells it from any other text. */
  readonly $id: 'SearchText';
};

/** The most conditions one search takes. */
const MAX_CONDITIONS = 10;

/** What every condition says: its field, and whether it asks for what does not meet it. */
interface Stated<Field extends string> {
  /** The field it asks of, as `SearchQuery` names it. */
  field: Field;
  /** Whether it asks for what does not meet it: `-status:'closed'`. */
  negated: boolean;
}
/** A condition that a field is one of some values: `status:'open,closed'`, `assignee:null`. */
export interface IsCondition<Field extends string, Held> extends Stated<Field> {
  operator: 'is';
  /** The values, one at least. */
  values: Held[];
}
/** A condition on one key of a map: `metadata['reference']:'A-15'`. */
export interface KeyCondition<Field extends string, Held> extends IsCondition<Field, Held> {
  /** The key it asks of. */
  key: string;
}
/** A condition that a value comes before or after another: `createdAt>='2026-01-31'`. */
export interface ComparedCondition<Field extends string, Held> extends Stated<Field> {
  /** Named as those of `Bounds`. */
  operator: 'gt' | 'gte' | 'lt' | 'lte';
  /** What it is compared with. */
  value: Held;
}
/** A condition that a text has some words: `text~'invoice'`. */
export interface ContainsCondition<Field extends string> extends Stated<Field> {
  operator: 'contains';
  /** The words. Escape what your store reads as a pattern, such as the `%` of SQL's `LIKE`. */
  value: string;
}

/** The conditions one field takes, by its schema. */
type FieldCondition<Field extends string, S extends TSchema> = S extends { $id: 'SearchText' }
  ? ContainsCondition<Field>
  : S extends TRecord<string, infer Held>
    ? KeyCondition<Field, StaticDecode<Held>>
    : ConditionOn<Field, StaticDecode<S>>;
/**
 * The conditions of a field that holds this value: an instant is only compared, and a day or a number is also
 * equal.
 */
type ConditionOn<Field extends string, Held> = [Timestamp] extends [Held]
  ? ComparedCondition<Field, Exclude<Held, null>>
  : Exclude<Held, null> extends Day | number
    ? IsCondition<Field, Held> | ComparedCondition<Field, Exclude<Held, null>>
    : IsCondition<Field, Held>;

/** The fields a search takes, each with the schema of its value. */
// eslint-disable-next-line typescript/consistent-indexed-object-style -- an inferred type keeps the names of its fields.
export type SearchFields = { readonly [field: string]: TSchema };
/** A condition of a search whose fields nobody named. */
type AnyCondition =
  | IsCondition<string, unknown>
  | KeyCondition<string, unknown>
  | ComparedCondition<string, unknown>
  | ContainsCondition<string>;
/** One condition of a search, told apart by its `field` and then by its `operator`. */
export type SearchCondition<Fields extends SearchFields = SearchFields> = string extends keyof Fields
  ? AnyCondition
  : { [Field in keyof Fields & string]: FieldCondition<Field, Fields[Field]> }[keyof Fields & string];
/** What a search asks, as a handler receives it. */
export interface SearchConditions<Fields extends SearchFields = SearchFields> {
  /** Whether a result meets all of the conditions or any of them. */
  match: 'all' | 'any';
  /** The conditions, in the order they were written. None when the caller sent no query: everything matches. */
  conditions: SearchCondition<Fields>[];
}

/** What the operators of the language say, and which kind of field takes each. */
const OPERATORS = { ':': 'is', '~': 'contains', '>': 'gt', '>=': 'gte', '<': 'lt', '<=': 'lte' } as const;
type Operator = keyof typeof OPERATORS;
const COMPARISONS: readonly Operator[] = ['>', '>=', '<', '<='];

/** One searchable field, as its schema says to read it. */
export interface SearchField {
  /** The operators it takes. */
  readonly operators: readonly Operator[];
  /** The schema of one value: without null, and for a map that of what a key holds. */
  readonly value: TSchema;
  /** Whether it may hold nothing: `assignee:null`. */
  readonly nullable: boolean;
  /** Whether a comma separates several values, which a text of any kind may have inside. */
  readonly several: boolean;
  /** The pattern of its keys, for a map. */
  readonly keys: string | undefined;
  /** Whether its values are numbers or booleans, which need no quotes. */
  readonly bare: boolean;
}

/** The members of a union without null, or the schema alone. */
const listMembers = (schema: TSchema): TSchema[] => {
  const { anyOf } = schema as { anyOf?: TSchema[] };
  return (anyOf ?? [schema]).filter((member) => (member as { type?: unknown }).type !== 'null');
};

/** The values a schema lists, or none when it lists no value. */
const listedValues = (schema: TSchema): unknown[] => {
  const { const: only, enum: listed } = schema as { const?: unknown; enum?: unknown[] };
  return only === undefined ? (listed ?? []) : [only];
};

/** The types a value may have, by the literals or the type its schema states. */
const listTypes = (schema: TSchema): Set<unknown> =>
  new Set(
    listMembers(schema).flatMap((member): unknown[] => {
      const listed = listedValues(member).map((listing) => typeof listing);
      const { type } = member as { type?: unknown };
      return listed.length > 0 ? listed : [type === 'integer' ? 'number' : type];
    }),
  );

/** The operators a value takes, by its schema. */
const listOperators = (schema: TSchema, types: ReadonlySet<unknown>): readonly Operator[] => {
  const { $id, format } = schema as { $id?: string; format?: string };
  if ($id === SearchText.$id) {
    return ['~'];
  }
  if ($id === 'Moment' || format === 'date-time') {
    return COMPARISONS;
  }
  return format === 'date' || types.has('number') ? [':', ...COMPARISONS] : [':'];
};

/** How a field is searched, by its schema. A field that no text can ask of throws a TypeError. */
export const searchField = (name: string, schema: TSchema): SearchField => {
  const held = readMap(schema as Record<string, unknown>);
  const holds = held ? (held[1] as TSchema) : schema;
  const members = listMembers(holds);
  const [first = schema] = members;
  const searched = members.length === 1 ? first : Type.Union(members);
  const types = listTypes(searched);
  const [type] = types;
  refuse(
    !/^[A-Za-z]\w*$/v.test(name),
    `SearchQuery: "${name}" is no name a query can write. Use letters, digits and underscores, the first a letter.`,
  );
  refuse(
    types.size !== 1 || !['string', 'number', 'boolean'].includes(String(type)),
    `SearchQuery: "${name}" holds no single kind of value. Give it the schema of one value, such as NoteStatus, Day, t.Integer() or SearchText, or Metadata for a map.`,
  );
  return {
    operators: held ? [':'] : listOperators(searched, types),
    value: searched,
    nullable: members.length < ((holds as { anyOf?: unknown[] }).anyOf?.length ?? 0),
    several: members.every(
      (member) =>
        listedValues(member).length > 0 || typeof (member as { pattern?: unknown }).pattern === 'string',
    ),
    keys: held?.[0],
    bare: type !== 'string',
  };
};

/**
 * One condition: `-`, its field, a map's key between brackets, the operator and the value. A text goes
 * between quotes, single or double, where `\` writes the next character as it is.
 */
const CONDITION =
  /(?<not>-)?(?<field>[A-Za-z]\w*)(?:\[(?<key>"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')\])?(?<operator>>=|<=|[:~<>])(?:(?<quoted>"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(?<bare>[^\s'"]+))(?=\s|$)/svy;
/** What joins two conditions: `AND`, `OR` or spaces alone, which are an `AND`. */
const JOIN = /\s+(?:(?<word>and|or)\s+)?/ivy;

/** A text between quotes, without them. */
const unquoted = (text: string): string => text.slice(1, -1).replaceAll(/\\(.)/gsv, '$1');

/** Why no search reads a query: what was expected and where, and never what was written. */
class SearchError extends Error {
  override readonly name = 'SearchError';
}
/** Refuses a query, saying what it expects. */
const expect = (met: boolean, message: string): void => {
  if (!met) {
    throw new SearchError(message);
  }
};

/** One condition as it was written, before its field reads it. */
interface Written {
  field: string;
  /** The key of a map, without its quotes. */
  key: string | undefined;
  operator: Operator;
  /** The value, without its quotes. */
  text: string;
  quoted: boolean;
  negated: boolean;
  /** Its first character in the query, counted from 1. */
  at: number;
}

/** The condition written at a position, and where it ends. */
const conditionAt = (query: string, position: number): { written: Written; end: number } => {
  CONDITION.lastIndex = position;
  const { groups } = CONDITION.exec(query) ?? {};
  if (!groups) {
    throw new SearchError(
      `must be conditions such as status:'open' AND createdAt>='2026-01-31', and at character ${position + 1} there is none`,
    );
  }
  const { not, field = '', key, operator, quoted, bare = '' } = groups;
  const written = {
    field,
    key: key === undefined ? undefined : unquoted(key),
    operator: operator as Operator,
    text: quoted === undefined ? bare : unquoted(quoted),
    quoted: quoted !== undefined,
    negated: not !== undefined,
    at: position + 1,
  };
  return { written, end: CONDITION.lastIndex };
};

/** The conditions a query writes, in order, and what joins them. */
const writtenConditions = (query: string): { match: 'all' | 'any'; written: Written[] } => {
  const { length } = query.trimEnd();
  const written: Written[] = [];
  const joins = new Set<'all' | 'any'>();
  let position = query.search(/\S|$/v);
  while (position < length) {
    const condition = conditionAt(query, position);
    written.push(condition.written);
    position = condition.end;
    if (position < length) {
      JOIN.lastIndex = position;
      joins.add(JOIN.exec(query)?.groups?.word?.toLowerCase() === 'or' ? 'any' : 'all');
      position = JOIN.lastIndex;
    }
  }
  expect(joins.size < 2, 'must join its conditions with AND or with OR, and never with both');
  expect(written.length <= MAX_CONDITIONS, `must have ${MAX_CONDITIONS} conditions at most`);
  return { match: joins.has('any') ? 'any' : 'all', written };
};

/** What a value of a field is, for a caller that wrote another. */
const valueWords = ({ value, bare }: SearchField): string => {
  const { minLength, description } = value as { minLength?: number; description?: string };
  const listed = listedValues(value);
  if (listed.length > 0) {
    return `one of ${listed.join(', ')}`;
  }
  if (minLength) {
    return `a text of ${minLength} characters or more`;
  }
  if (bare) {
    return listTypes(value).has('boolean') ? 'true or false' : 'a number within its limits';
  }
  return description ? `a value of its kind. ${description}` : 'a value of its kind';
};

/** A value written without quotes as JSON has it: a number, true or false, or else the text. */
const parseLiteral = (text: string): unknown => {
  if (text === 'true' || text === 'false') {
    return text === 'true';
  }
  return /^-?\d+(?:\.\d+)?$/v.test(text) ? Number(text) : text;
};

/** A field's value from its text, as its schema decodes it. */
const askedValue = (name: string, field: SearchField, text: string): unknown => {
  const decoded = decodeInput(field.value, field.bare ? parseLiteral(text) : text);
  if (!decoded.ok) {
    throw new SearchError(`must give ${name} ${valueWords(field)}`);
  }
  return decoded.value;
};

/** The values of a condition with `:`: null, one, or several where a comma separates them. */
const askedValues = (field: SearchField, { field: name, text, quoted }: Written): unknown[] => {
  if (text === 'null' && !quoted) {
    expect(field.nullable, `must not ask for null of ${name}, which always has a value`);
    return [null];
  }
  const parts =
    field.several && !admitsValue(field.value, text) ? text.split(',').map((part) => part.trim()) : [text];
  return parts.map((part) => askedValue(name, field, part));
};

/** A written condition as its field reads it. */
const readCondition = (
  fields: ReadonlyMap<string, SearchField>,
  written: Written,
): SearchCondition<SearchFields> => {
  const { field: name, key, operator, text, quoted, negated, at } = written;
  const field = fields.get(name);
  if (!field) {
    throw new SearchError(`must ask of ${[...fields.keys()].join(', ')}, and at character ${at} it does not`);
  }
  const { operators, keys, bare } = field;
  expect(
    operators.includes(operator),
    `must compare ${name} with ${operators.join(', ')}, and at character ${at} it does not`,
  );
  expect(keys !== undefined || key === undefined, `must not give ${name} a key`);
  expect(
    keys === undefined || (key !== undefined && schemaPattern(keys).test(key)),
    `must name a key of ${name}: ${name}['reference']:'A-15'`,
  );
  expect(
    quoted || bare || text === 'null',
    `must write the value of ${name} between quotes, at character ${at}`,
  );
  const stated = { field: name, ...(key === undefined ? {} : { key }), negated };
  const condition =
    operator === ':'
      ? { ...stated, operator: 'is', values: askedValues(field, written) }
      : { ...stated, operator: OPERATORS[operator], value: askedValue(name, field, text) };
  return condition as SearchCondition<SearchFields>;
};

/** What reading a query answers: its conditions, or why it is refused, which never repeats what was written. */
export type ReadSearch = { ok: true; value: SearchConditions } | { ok: false; message: string };

/** The conditions a query asks of these fields. */
export const readSearch = (fields: ReadonlyMap<string, SearchField>, query: string): ReadSearch => {
  try {
    const { match, written } = writtenConditions(query);
    return { ok: true, value: { match, conditions: written.map((each) => readCondition(fields, each)) } };
  } catch (error) {
    if (error instanceof SearchError) {
      return { ok: false, message: error.message };
    }
    throw error;
  }
};

/** What a caller reads of a field: its operators, and its values when they are few. */
const fieldWords = (name: string, field: SearchField): string => {
  const listed = field.value ? listedValues(field.value) : [];
  const written = field.keys === undefined ? name : `${name}['key']`;
  const choices = listed.length > 0 && listed.length <= 12 ? ` ${listed.join(' | ')}` : '';
  return `${written} (${field.operators.join(' ')}${choices}${field.nullable ? ' | null' : ''})`;
};

/** How a query is written, for whoever reads the contract: a person, or an agent that has no other page. */
export const searchDescription = (fields: ReadonlyMap<string, SearchField>): string =>
  [
    "Conditions such as status:'open' AND createdAt>='2026-01-31', joined by AND or by OR, never both. Without it, everything matches.",
    'A minus before a condition negates it. Texts and dates go between quotes, and a comma separates several ids or listed values.',
    `Fields: ${[...fields].map(([name, field]) => fieldWords(name, field)).join(', ')}.`,
  ].join(' ');
