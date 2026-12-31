/**
 * Schema validation: the decoder of an operation's input, the guard that admits only bounded plain JSON, and
 * the reader of untrusted data such as a stored record or a provider's or a model's answer.
 */
import type { TSchema } from 'typebox';

import { SchemaValidationError } from './input';
import { decodeIssues, jsonPointer } from './issues';
import type { StaticDecode } from './json-schema';
import { admitsValue, DecodeUnsafe, fillDefaults, hasCodec, Value, withoutUnknownKeys } from './typebox';

/**
 * Whether a value is a bounded plain JSON tree, which TypeBox's traversals expect and every transport admits:
 * no cycles, class instances, functions, non-finite numbers, nesting beyond 100 levels or own `__proto__`
 * key.
 */
const boundedInput = (value: unknown, depth = 0, parents = new Set<object>()): boolean => {
  if (depth > 100) {
    return false;
  }
  if (value === undefined || value === null || typeof value === 'string' || typeof value === 'boolean') {
    return true;
  }
  if (typeof value === 'number') {
    return Number.isFinite(value);
  }
  if (typeof value !== 'object' || parents.has(value)) {
    return false;
  }
  if (
    !Array.isArray(value) &&
    Object.getPrototypeOf(value) !== Object.prototype &&
    Object.getPrototypeOf(value) !== null
  ) {
    return false;
  }
  // JSON.parse keeps "__proto__" as an own key, and copying it by assignment would make it the copy's
  // prototype, whose keys no strict schema sees: plain JSON data never needs it.
  if (Object.hasOwn(value, '__proto__')) {
    return false;
  }
  parents.add(value);
  const valid = Object.values(value).every((child) => boundedInput(child, depth + 1, parents));
  parents.delete(value);
  return valid;
};

/**
 * Decodes input: a bounded JSON tree, its defaults, its rules and its codecs. Throws a
 * `SchemaValidationError` when refused, and what a codec of the owner throws.
 */
const admitSchema = <Schema extends TSchema>(
  schema: Schema,
  input: unknown,
  dropUnknown = false,
): { value: StaticDecode<Schema>; checked: unknown } => {
  if (!boundedInput(input)) {
    throw new SchemaValidationError([
      { code: 'invalid_input', message: 'Input must be a bounded plain JSON tree.', path: [] },
    ]);
  }
  // `dropUnknown` removes the keys an object does not admit (`additionalProperties: true` keeps them).
  const copy = dropUnknown ? withoutUnknownKeys(schema, input) : Value.Clone(input);
  const checked = fillDefaults(schema, copy);
  if (!admitsValue(schema, checked)) {
    Value.Assert(schema, checked);
  }
  if (!hasCodec(schema)) {
    return { value: checked as StaticDecode<Schema>, checked };
  }
  // Decoding changes objects in place: what the schema checked stays as it was checked.
  const decoded = DecodeUnsafe({}, schema, Value.Clone(checked)) as StaticDecode<Schema>;
  return { value: decoded, checked };
};

/** Field issues a refusal carries: enough to correct the input, never an input value. */
interface InputIssue {
  /** RFC 6901 JSON Pointer to the refused field; empty for the whole input. */
  path: string;
  /** Why the field was refused, for people, at most 256 characters; it never contains the input value. */
  message: string;
}
/** The longest path or message one issue carries. */
const MAX_ISSUE_TEXT = 256;

/**
 * Decodes input as `admitSchema` does, and answers a refusal as `INVALID_INPUT`: where it failed and what was
 * expected, never a value.
 */
export const decodeInput = <Schema extends TSchema>(schema: Schema, input: unknown) => {
  const admitted = admitInput(schema, input);
  return admitted.ok ? { ok: true as const, value: admitted.value } : admitted;
};

/**
 * `decodeInput`, also answering, for an admitted input, `checked`: the plain JSON its schema checked before
 * any codec ran, the one shape the schema's own keywords describe.
 */
export const admitInput = <Schema extends TSchema>(schema: Schema, input: unknown) => {
  let admitted: { value: StaticDecode<Schema>; checked: unknown };
  try {
    admitted = admitSchema(schema, input);
  } catch (error) {
    const refused = decodeIssues(error);
    if (!refused) {
      throw error;
    }
    const issues: InputIssue[] = refused.map((issue) => ({
      path: jsonPointer(issue.path).length <= MAX_ISSUE_TEXT ? jsonPointer(issue.path) : '',
      message: issue.message.slice(0, MAX_ISSUE_TEXT),
    }));
    return {
      ok: false as const,
      error: {
        code: 'INVALID_INPUT' as const,
        message: 'The input does not match its schema.',
        retryable: false,
        data: { issues },
      },
    };
  }
  return { ok: true as const, value: admitted.value, checked: admitted.checked };
};

/**
 * What `checkSchema` answers: the decoded data, `StaticDecode<S>` (which is `Static<S>` unless `S` holds a
 * TypeBox codec), or the error that lists its first issues.
 */
export type Checked<S extends TSchema> =
  | {
      /** Tells the two answers apart: test it before you read `data`. */
      success: true;
      /** The value as its type says: defaults filled in, unknown keys dropped, codecs decoded. */
      data: StaticDecode<S>;
      error?: never;
    }
  | {
      /** Tells the two answers apart: test it before you read `data`. */
      success: false;
      /** Its `issues` name the fields and the rules they break, never a value. */
      error: SchemaValidationError;
      data?: never;
    };

/**
 * Reads what you did not write, such as a stored record or a provider's answer: drops unknown keys, applies
 * defaults and runs codecs.
 */
export const checkSchema = <S extends TSchema>(
  /** What it should be. */
  schema: S,
  /** What came, of any type. */
  input: unknown,
): Checked<S> => {
  try {
    const { value } = admitSchema(schema, input, true);
    return { success: true, data: value };
  } catch (error) {
    const issues = decodeIssues(error);
    if (!issues) {
      throw error;
    }
    const validationError = new SchemaValidationError(issues);
    return { success: false, error: validationError };
  }
};

/** `checkSchema`, throwing its SchemaValidationError on refusal. */
export const readSchema = <S extends TSchema>(
  /** What it should be. */
  schema: S,
  /** What came, of any type. */
  input: unknown,
): StaticDecode<S> => {
  const checked = checkSchema(schema, input);
  if (!checked.success) {
    throw checked.error;
  }
  return checked.data;
};
