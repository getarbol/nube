/**
 * How an input field travels in a query string: one rule for the decoder and for the clients a gateway
 * generates. It runs in a browser.
 */
import type { OperationShape } from '../application/manifest';
import type { Result } from '../errors/result';
import { isRecord } from '../internal/checks';
import type { SchemaKeywords } from '../schemas/json-schema';
import { operationPathParameters } from './paths';

/** What one value in a query string is read as. */
type Scalar = 'string' | 'integer' | 'number' | 'boolean';
/**
 * How one input field travels in a query string: as one value, as a list of them separated by commas, or as
 * bounds, one key each: `createdAt[gte]=2026-01-01`.
 */
export type QueryKind = Scalar | 'list' | 'bounds';
/** How a query field is read: what its value is, or what each entry of its list is. */
interface QueryField {
  readonly kind: Scalar;
  readonly list: boolean;
}
/** How one key of a query string is read. */
export interface QueryKey extends QueryField {
  /** Where its value goes in the input: `['tags']`, or `['createdAt', 'gte']` for the key `createdAt[gte]`. */
  readonly path: readonly [field: string, bound?: string];
  /** Whether each time it is sent it says one entry of its list, as `tags[]=a&tags[]=b` does. */
  readonly repeats: boolean;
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
const listLiterals = (schema: Record<string, unknown>): unknown[] => {
  const listed = 'const' in schema ? [schema.const] : schema.enum;
  return Array.isArray(listed) ? listed.filter((literal: unknown) => literal !== null) : [];
};

/** The one kind of value a schema admits, from the type it states or the literals it lists, or null. */
const scalarKind = (schema: Record<string, unknown>): Scalar | null => {
  const types =
    schema.type === undefined ? listLiterals(schema).map((literal) => typeof literal) : [schema.type];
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

/**
 * How a query field of this schema is read, its `$ref`s followed through `resolve`, or null when no text is
 * one.
 */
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

/** What a range may say of a value, as `Bounds` declares it. */
const BOUNDS = new Set(['gt', 'gte', 'lt', 'lte']);

/**
 * How each bound of a range is read, or null for a schema that is no range: an object of `gt`, `gte`, `lt`
 * and `lte`.
 */
const boundFields = (schema: unknown, resolve?: SchemaResolver): [string, QueryField][] | null => {
  const target = resolved(schema, resolve);
  if (!isRecord(target) || !isRecord(target.properties)) {
    return null;
  }
  const bounds = Object.entries(target.properties).flatMap(([bound, edge]) => {
    const field = BOUNDS.has(bound) ? queryField(edge, resolve) : null;
    return field && !field.list ? [[bound, field] satisfies [string, QueryField]] : [];
  });
  return bounds.length > 0 && bounds.length === Object.keys(target.properties).length ? bounds : null;
};

/**
 * How one input field travels in a query string, its `$ref`s followed through `resolve`, or null when it
 * cannot: nested lists do not, nor any object but a range.
 */
export const queryKind = (schema: unknown, resolve?: SchemaResolver): QueryKind | null => {
  const field = queryField(schema, resolve);
  if (field) {
    return field.list ? 'list' : field.kind;
  }
  return boundFields(schema, resolve) && 'bounds';
};

/** An integer as a query value: no leading zeros and at most 16 digits, so it stays exact. */
const INTEGER = /^-?(?:0|[1-9]\d{0,15})$/v;
/** A decimal number as a query value, with an optional exponent. */
const NUMBER = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+\-]?\d+)?$/v;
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
/** How a key that no field states is read: as text, which the input's schema then refuses. */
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

/**
 * The keys of a query string that carry one field: a list has two, `tags` and `tags[]`, and a range one for
 * each bound.
 */
const listQueryKeys = (name: string, schema: unknown): [string, QueryKey][] => {
  const field = queryField(schema);
  if (field) {
    const whole = { ...field, path: [name], repeats: false } as const;
    const each = { ...whole, list: false, repeats: true };
    return field.list
      ? [
          [name, whole],
          [`${name}[]`, each],
        ]
      : [[name, whole]];
  }
  return (boundFields(schema) ?? []).map(([bound, edge]) => [
    `${name}[${bound}]`,
    { ...edge, path: [name, bound], repeats: false },
  ]);
};

/** How each key that carries an input field outside the path is read; a field with no kind has none. */
export const queryKeys = (op: OperationShape): ReadonlyMap<string, QueryKey> =>
  new Map(fieldsOutsidePath(op).flatMap(([name, schema]) => listQueryKeys(name, schema)));

/** The input field a key of a query string names: `createdAt` for `createdAt[gte]`, and `tags` for `tags[]`. */
export const fieldOfKey = (key: string): string => key.replace(/\[\w*\]$/v, '');

/** Why an input is refused: where, from the input's root, and what was expected. Never the value. */
export interface RefusedField {
  path: readonly string[];
  message: string;
}

/** What is wrong with the keys of a query string, whatever they carry, or undefined. */
const refusedKeys = (
  keys: ReadonlyMap<string, QueryKey>,
  params: URLSearchParams,
): RefusedField | undefined => {
  const sent = [...params.keys()];
  // Assigning "__proto__" would set the input's prototype rather than a field no schema declares.
  if (sent.includes('__proto__')) {
    return { path: ['__proto__'], message: 'must not be present' };
  }
  const once = sent.filter((key, index) => !keys.get(key)?.repeats || sent.indexOf(key) === index);
  // `tags=a&tags[]=b` says one field twice, and so does a key that takes no list.
  const places = once.map((key) => (keys.get(key)?.path ?? [key]).join('.'));
  const twice = once.find((_, index) => places.indexOf(places[index] ?? '') !== index);
  if (twice !== undefined) {
    return { path: [...(keys.get(twice)?.path ?? [twice])] as string[], message: 'must be sent once' };
  }
  const bare = sent.find((key) => !keys.has(key) && boundKeys(keys, key).length > 0);
  return bare === undefined
    ? undefined
    : { path: [bare], message: `must say how it compares: ${boundKeys(keys, bare).join(', ')}` };
};

/**
 * The keys that carry the bounds of a field, `createdAt[gte]` and the others it takes; none for any other
 * field.
 */
const boundKeys = (keys: ReadonlyMap<string, QueryKey>, field: string): string[] =>
  [...keys].filter(([, { path }]) => path.length > 1 && path[0] === field).map(([key]) => key);

/**
 * An input from its query string, each declared field read as its kind:
 * `?limit=2&active=true&tags=a,b&createdAt[gte]=2026-01-01` is `{ limit: 2, active: true, tags: ['a', 'b'],
 * createdAt: { gte: '2026-01-01' } }`.
 */
export const queryInput = (
  keys: ReadonlyMap<string, QueryKey>,
  params: URLSearchParams,
): Result<Record<string, unknown>, RefusedField> => {
  const refused = refusedKeys(keys, params);
  if (refused) {
    return { ok: false, error: refused };
  }
  const input: Record<string, unknown> = {};
  for (const [key, text] of params) {
    const { path, repeats, ...field } = keys.get(key) ?? { ...AS_TEXT, path: [key] as const, repeats: false };
    const parsed = readField(field, text);
    if (parsed === null) {
      const { one, list } = READERS[field.kind];
      const at = path.filter((part) => part !== undefined);
      return { ok: false, error: { path: at, message: field.list ? list : one } };
    }
    const [name, bound] = path;
    if (repeats) {
      input[name] = [...((input[name] as unknown[] | undefined) ?? []), parsed];
    } else {
      input[name] =
        bound === undefined ? parsed : { ...(input[name] as object | undefined), [bound]: parsed };
    }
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
  const literals = listLiterals(schema);
  return schema.type === undefined
    ? literals.length === 0 || literals.some((literal) => typeof literal === 'string')
    : schema.type === 'string';
};

/** What a field a query string cannot carry is, and what to write instead. */
const unreadableField = ({ type }: SchemaKeywords): string => {
  if (type === 'object') {
    return 'an object. Write one flat field for each thing it compares, such as status or ownerId, and Bounds(Day) for a range.';
  }
  return type === 'array'
    ? 'a list of something else. Write a list of ids or of other plain values, such as t.Array(t.String()).'
    : 'no single kind of value. Write the one kind it takes, such as t.Integer(), or t.String().';
};

/** Whether an operation reads its fields one by one, from its query and headers, instead of from a JSON body. */
export const readsSingleFields = (http: OperationShape['http']): boolean =>
  http?.method === 'GET' || http?.method === 'DELETE' || http?.body === 'bytes';

/**
 * Refuses an operation that reads its fields from a query string and declares one that no query string
 * carries: the route would be published, and every call that sent that field would be refused.
 */
export const checkQueryFields = (name: string, op: OperationShape): void => {
  const unreadable = readsSingleFields(op.http)
    ? fieldsOutsidePath(op).filter(([, schema]) => !queryKind(schema) && !mayBeText(schema))
    : [];
  if (unreadable.length === 0) {
    return;
  }
  const method = op.http?.method;
  const reader =
    op.http?.body === 'bytes' ? 'a byte body reads its other fields' : `a ${method} reads its input`;
  throw new TypeError(
    [
      `Operation "${name}": ${reader} from the query string, which carries text, numbers, booleans, and lists and ranges of them.`,
      ...unreadable.map(([field, schema]) => `  input.${field}: ${unreadableField(schema)}`),
      ...(method === 'GET'
        ? ["Or take the input as a JSON body: a POST, with effect: 'read' when it changes nothing."]
        : []),
      'The API conventions cover this under "Query".',
    ].join('\n'),
  );
};
