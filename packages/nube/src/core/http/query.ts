/**
 * How an input field travels in a query string: the one rule the HTTP decoder reads a query by and a gateway's
 * generated clients write it by, so the two agree without coordinating, the decoder itself, and the check that every
 * field of an operation can travel that way. Browser-safe: no runtime, no schema library.
 */
import type { OperationShape } from '../application/manifest';
import type { Result } from '../errors/result';
import { isRecord } from '../internal/checks';
import type { SchemaKeywords } from '../schemas/json-schema';
import { operationPathParameters } from './paths';

/** What one value in a query string is read as. */
type Scalar = 'string' | 'integer' | 'number' | 'boolean';
/** How one input field travels in a query string: as one value, or as a list of them separated by commas. */
export type QueryKind = Scalar | 'list';
/** How a query field is read: what its value is, or what each entry of its list is. */
export interface QueryField {
  readonly kind: Scalar;
  readonly list: boolean;
}
/** Resolves a local `$ref` (`#/components/schemas/<name>`) of a bundled document. */
export type SchemaResolver = (reference: string) => unknown;

/** A schema with its `$ref`s followed through `resolve`, up to 16 deep; undefined when one cannot be. */
const resolved = (schema: unknown, resolve: SchemaResolver | undefined): unknown => {
  let followed = schema;
  for (let depth = 0; isRecord(followed) && typeof followed.$ref === 'string'; depth += 1) {
    if (!resolve || depth > 16) {
      return undefined;
    }
    followed = resolve(followed.$ref);
  }
  return followed;
};

/** What a schema that admits one of several things admits, null aside: each type it states, or its members. */
const alternatives = (schema: Record<string, unknown>): unknown[] | undefined => {
  const { type, anyOf, oneOf } = schema;
  const types = Array.isArray(type) && type.map((stated: unknown) => ({ ...schema, type: stated }));
  const members = [types, anyOf, oneOf].find((listed) => Array.isArray(listed)) as unknown[] | undefined;
  return members?.filter((member) => !(isRecord(member) && member.type === 'null'));
};

/** The literals a schema lists, null aside, or none when it lists no literal. */
const literalsOf = (schema: Record<string, unknown>): unknown[] => {
  const listed = 'const' in schema ? [schema.const] : schema.enum;
  return Array.isArray(listed) ? listed.filter((literal: unknown) => literal !== null) : [];
};

/** The one kind of value a schema admits, from the type it states or the literals it lists, or null. */
const scalarKind = (schema: Record<string, unknown>): Scalar | null => {
  const types =
    schema.type === undefined ? literalsOf(schema).map((literal) => typeof literal) : [schema.type];
  const [kind] = types;
  const isScalar = kind === 'string' || kind === 'integer' || kind === 'number' || kind === 'boolean';
  return isScalar && types.every((type) => type === kind) ? kind : null;
};

/** How a union travels, given its members: as their one kind, and as a list when any of them is one. */
const unionField = (members: readonly (QueryField | null)[]): QueryField | null => {
  const [first] = members;
  if (!first || members.some((member) => member?.kind !== first.kind)) {
    return null;
  }
  return { kind: first.kind, list: members.some((member) => member?.list) };
};

/** How a query field of this schema is read, its `$ref`s followed through `resolve`, or null when no text is one. */
const queryField = (schema: unknown, resolve?: SchemaResolver): QueryField | null => {
  const target = resolved(schema, resolve);
  if (!isRecord(target)) {
    return null;
  }
  const members = alternatives(target);
  if (members) {
    return unionField(members.map((member) => queryField(member, resolve)));
  }
  if (target.type === 'array') {
    const entry = queryField(target.items, resolve);
    return entry && !entry.list ? { kind: entry.kind, list: true } : null;
  }
  const kind = scalarKind(target);
  return kind && { kind, list: false };
};

/**
 * How one input field travels in a query string, its `$ref`s followed through `resolve`, or null when it
 * cannot: objects and nested lists do not.
 */
export const queryKind = (schema: unknown, resolve?: SchemaResolver): QueryKind | null => {
  const field = queryField(schema, resolve);
  return field && (field.list ? 'list' : field.kind);
};

/** An integer as a query value: no leading zeros and at most 16 digits, so it stays exact. */
const INTEGER = /^-?(?:0|[1-9]\d{0,15})$/;
/** A decimal number as a query value, with an optional exponent. */
const NUMBER = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/;
/** How text is read as each kind, `null` refusing it, and what a refusal says of one value and of a list. */
const READERS: Readonly<Record<Scalar, { read: (text: string) => unknown; one: string; list: string }>> = {
  string: { read: (text) => text, one: 'must be string', list: 'must be values separated by commas' },
  integer: {
    read: (text) => (INTEGER.test(text) ? Number(text) : null),
    one: 'must be integer',
    list: 'must be integers separated by commas',
  },
  number: {
    read: (text) => (NUMBER.test(text) && Number.isFinite(Number(text)) ? Number(text) : null),
    one: 'must be number',
    list: 'must be numbers separated by commas',
  },
  boolean: {
    read: (text) => (text === 'true' || text === 'false' ? text === 'true' : null),
    one: 'must be boolean: true or false',
    list: 'must be true or false, separated by commas',
  },
};
/** How a field that states no kind is read, such as one its schema does not declare, which then refuses it. */
const AS_TEXT: QueryField = { kind: 'string', list: false };

/** A field's value from its text, or null for text that is not of its kind. */
const readField = ({ kind, list }: QueryField, text: string): unknown => {
  const { read } = READERS[kind];
  if (!list) {
    return read(text);
  }
  const entries = text.split(',').map((entry) => (entry ? read(entry) : null));
  return entries.includes(null) ? null : entries;
};

/** An operation's input fields outside its path, by name. */
const fieldsOutsidePath = (op: OperationShape): [string, SchemaKeywords][] => {
  const path = new Set(op.http ? operationPathParameters(op.http.path) : []);
  const { properties = {} } = op.input as SchemaKeywords;
  return Object.entries(properties).filter(([field]) => !path.has(field));
};

/** How each input field outside the path is read from a query string; a field with no kind is absent. */
export const queryFields = (op: OperationShape): ReadonlyMap<string, QueryField> => {
  const fields = new Map<string, QueryField>();
  for (const [name, schema] of fieldsOutsidePath(op)) {
    const field = queryField(schema);
    if (field) {
      fields.set(name, field);
    }
  }
  return fields;
};

/** Why an input is refused: the field, and what was expected. Never the value. */
export interface RefusedField {
  field: string;
  message: string;
}

/**
 * An input from its query string, each declared field read once as its kind:
 * `?limit=2&active=true&tags=a,b` is `{ limit: 2, active: true, tags: ['a', 'b'] }`.
 */
export const queryInput = (
  fields: ReadonlyMap<string, QueryField>,
  params: URLSearchParams
): Result<Record<string, unknown>, RefusedField> => {
  const keys = [...params.keys()];
  const repeated = keys.find((key, index) => keys.indexOf(key) !== index);
  if (repeated !== undefined) {
    return { ok: false, error: { field: repeated, message: 'must be sent once' } };
  }
  const input: Record<string, unknown> = {};
  for (const [key, text] of params) {
    // Assigning "__proto__" would set the input's prototype rather than a field no schema declares.
    if (key === '__proto__') {
      return { ok: false, error: { field: key, message: 'must not be present' } };
    }
    const field = fields.get(key) ?? AS_TEXT;
    const parsed = readField(field, text);
    if (parsed === null) {
      const { one, list } = READERS[field.kind];
      return { ok: false, error: { field: key, message: field.list ? list : one } };
    }
    input[key] = parsed;
  }
  return { ok: true, value: input };
};

/** Whether a schema may admit text, which a field with no kind is read as: one that states no type does. */
const mayBeText = (schema: unknown): boolean => {
  if (!isRecord(schema)) {
    return true;
  }
  const members = alternatives(schema);
  if (members) {
    return members.some(mayBeText);
  }
  if (Array.isArray(schema.allOf)) {
    return schema.allOf.every(mayBeText);
  }
  const literals = literalsOf(schema);
  return schema.type === undefined
    ? !literals.length || literals.some((literal) => typeof literal === 'string')
    : schema.type === 'string';
};

/** What a field a query string cannot carry is, and what to write instead. */
const unreadableField = ({ type }: SchemaKeywords): string => {
  if (type === 'object') {
    return 'an object. Write one flat field for each thing it compares, such as status or ownerId.';
  }
  return type === 'array'
    ? 'a list of something else. Write a list of ids or of other plain values, such as t.Array(t.String()).'
    : 'no single kind of value. Write the one kind it takes, such as t.Integer(), or t.String().';
};

/** Whether an operation reads its fields one by one, from its query and headers, instead of from a JSON body. */
export const readsSingleFields = (http: OperationShape['http']): boolean =>
  http?.method === 'GET' || http?.body === 'bytes';

/**
 * Refuses an operation that reads its fields from a query string and declares one that no query string carries: the
 * route would be published, and every call that sent that field would be refused.
 */
export const checkQueryFields = (name: string, op: OperationShape): void => {
  const unreadable = readsSingleFields(op.http)
    ? fieldsOutsidePath(op).filter(([, schema]) => !queryField(schema) && !mayBeText(schema))
    : [];
  if (!unreadable.length) {
    return;
  }
  const isGet = op.http?.method === 'GET';
  const reader = isGet ? 'a GET reads its input' : 'a byte body reads its other fields';
  throw new TypeError(
    [
      `Operation "${name}": ${reader} from the query string, which carries text, numbers, booleans and lists of them.`,
      ...unreadable.map(([field, schema]) => `  input.${field}: ${unreadableField(schema)}`),
      ...(isGet
        ? ["Or take the input as a JSON body: a POST, with effect: 'read' when it changes nothing."]
        : []),
      'The API conventions cover this under "Query".',
    ].join('\n')
  );
};
