import type { OperationShape } from '../application/manifest';
/**
 * How an input field travels in a query string: the one rule the HTTP decoder reads a GET's query by and a
 * gateway's generated clients write it by, so the two agree without coordinating, and the decoder itself.
 * Browser-safe: no runtime, no schema library.
 */
import type { Result } from '../errors/result';
import { isRecord } from '../internal/checks';
import type { SchemaKeywords } from '../schemas/json-schema';
import { operationPathParameters } from './paths';

/** How one input field travels in a query string. */
export type QueryKind = 'string' | 'integer' | 'number' | 'boolean' | 'list';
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

/** The kind a union travels as, given its members': a list beside text is a list, and any other mix is none. */
const unionKind = (kinds: readonly (QueryKind | null)[]): QueryKind | null => {
  const [first] = kinds;
  if (!first || kinds.includes(null)) {
    return null;
  }
  if (kinds.includes('list')) {
    const listsOnly = kinds.every((kind) => kind === 'list' || kind === 'string');
    return listsOnly ? 'list' : null;
  }
  const sameKind = kinds.every((kind) => kind === first);
  return sameKind ? first : null;
};

/** Whether a schema admits text alone. */
const isText = (schema: Record<string, unknown>): boolean =>
  schema.type === 'string' ||
  typeof schema.const === 'string' ||
  (Array.isArray(schema.enum) && schema.enum.every((entry) => typeof entry === 'string'));

/**
 * How one input field travels in a query string, its `$ref`s followed through `resolve`, or null when it
 * cannot: objects and nested lists do not.
 */
export const queryKind = (schema: unknown, resolve?: SchemaResolver): QueryKind | null => {
  const target = resolved(schema, resolve);
  if (!isRecord(target)) {
    return null;
  }
  const branches = [target.anyOf, target.oneOf].find((members) => Array.isArray(members)) as
    | unknown[]
    | undefined;
  if (branches) {
    const kinds = branches
      .filter((branch) => !(isRecord(branch) && branch.type === 'null'))
      .map((branch) => queryKind(branch, resolve));
    return unionKind(kinds);
  }
  if (target.type === 'array') {
    const itemKind = queryKind(target.items, resolve);
    return itemKind === 'string' ? 'list' : null;
  }
  if (isText(target)) {
    return 'string';
  }
  return target.type === 'integer' || target.type === 'number' || target.type === 'boolean'
    ? target.type
    : null;
};

/** An integer as a query value: no leading zeros and at most 16 digits, so it stays exact. */
const INTEGER = /^-?(?:0|[1-9]\d{0,15})$/;
/** A decimal number as a query value, with an optional exponent. */
const NUMBER = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/;
/** How a query value is read as each kind; `null` refuses it. */
const READERS: Readonly<Record<QueryKind, (text: string) => unknown>> = {
  string: (text) => text,
  integer: (text) => (INTEGER.test(text) ? Number(text) : null),
  number: (text) => (NUMBER.test(text) && Number.isFinite(Number(text)) ? Number(text) : null),
  boolean: (text) => (text === 'true' || text === 'false' ? text === 'true' : null),
  list: (text) => (text.split(',').every(Boolean) ? text.split(',') : null),
};

/** What each kind expects, as a refusal says it. */
const EXPECTED: Readonly<Record<QueryKind, string>> = {
  string: 'must be string',
  integer: 'must be integer',
  number: 'must be number',
  boolean: 'must be boolean: true or false',
  list: 'must be values separated by commas',
};

/** A GET's query fields and the kind each one is read as: every input field outside the path. */
export const queryKinds = (op: OperationShape): ReadonlyMap<string, QueryKind> => {
  const path = new Set(op.http ? operationPathParameters(op.http.path) : []);
  const kinds = new Map<string, QueryKind>();
  for (const [field, schema] of Object.entries((op.input as SchemaKeywords).properties ?? {})) {
    const kind = path.has(field) ? null : queryKind(schema);
    if (kind) {
      kinds.set(field, kind);
    }
  }
  return kinds;
};

/** Why a query is refused: the field, and what was expected. Never the value. */
interface RefusedField {
  field: string;
  message: string;
}

/**
 * A GET's input from its query string, each declared field read once as its kind:
 * `?limit=2&active=true&tags=a,b` is `{ limit: 2, active: true, tags: ['a', 'b'] }`.
 */
export const queryInput = (
  kinds: ReadonlyMap<string, QueryKind>,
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
    const kind = kinds.get(key) ?? 'string';
    const parsed = READERS[kind](text);
    if (parsed === null) {
      return { ok: false, error: { field: key, message: EXPECTED[kind] } };
    }
    input[key] = parsed;
  }
  return { ok: true, value: input };
};
