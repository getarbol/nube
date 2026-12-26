/**
 * Turns a refused decode into field issues whose paths start at the input's root, as the INVALID_INPUT
 * failure carries them: each of TypeBox's errors at its value's path, a missing or unexpected property at its
 * own, and a refinement's message at the value it refines. A value the project's own code gave is no input to refuse: its
 * first issue is the `ProjectError` that says which field to correct.
 */
import type { TSchema } from 'typebox';
import type { TLocalizedValidationError } from 'typebox/error';

import { ProjectError, isRecord } from '../internal/checks';
import { pointerSegments } from './json-schema';
import { admitsValue, AssertError, MAX_ISSUES, Value } from './typebox';
import { tellUnions } from './unions';

/**
 * One refused field: a code, a message that names the expectation and never the value, and the path to the
 * field.
 */
export interface SchemaIssue {
  /** The kind of issue, such as `invalid_input` for a schema mismatch or `custom` for a refinement. */
  code: string;
  /** Why the field was refused, for people; it names the expectation, never the value. */
  message: string;
  /** The keys and array indexes that lead to the refused field; empty when the whole value is refused. */
  path: (string | number)[];
}
/** The issues of a refused value, as `readSchema` throws it and `checkSchema` returns it. */
export class SchemaValidationError extends TypeError {
  /** The first ten issues of the refused value; the error's message is the first one's. */
  readonly issues: SchemaIssue[];
  constructor(issues: SchemaIssue[]) {
    super(issues[0]?.message ?? 'The input does not match its schema.');
    this.name = 'SchemaValidationError';
    this.issues = issues;
  }
}

/** An error's issues: one for each field it names, or one for the value it refused. */
const errorIssues = (error: TLocalizedValidationError): SchemaIssue[] => {
  const { keyword, params, message, instancePath } = error;
  const issue = (rule: string, ...field: string[]): SchemaIssue => ({
    code: keyword === '~refine' ? 'custom' : 'invalid_input',
    message: rule,
    path: [...pointerSegments(instancePath), ...field],
  });
  switch (keyword) {
    case 'required': {
      return params.requiredProperties.map((name) => issue('must be present', name));
    }
    case 'unevaluatedProperties': {
      return params.unevaluatedProperties.map((name) => issue('must not be present', String(name)));
    }
    // A field an object does not declare is refused at its own path, by `false`, before the object names it again.
    case 'boolean': {
      return [issue('must not be present')];
    }
    case 'additionalProperties': {
      return [];
    }
    default: {
      return [issue(message)];
    }
  }
};

/**
 * Whether an error only repeats the one before it. The members of an intersection say which fields they declare when they
 * admit the value: when one refuses a field, every field is taken for one that none declares.
 */
const isEcho = (error: TLocalizedValidationError, before?: TLocalizedValidationError): boolean =>
  error.keyword === 'unevaluatedProperties' &&
  `${before?.instancePath}/`.startsWith(`${error.instancePath}/`);

/** Field issues for TypeBox's errors, in their order and at most `MAX_ISSUES`. */
export const schemaIssues = (errors: readonly TLocalizedValidationError[]): SchemaIssue[] =>
  tellUnions(errors)
    .filter((error, index, told) => !isEcho(error, told[index - 1]))
    .flatMap(errorIssues)
    .slice(0, MAX_ISSUES);

/**
 * The issues of a refused decode, at most `MAX_ISSUES`, each with its path from the input's root, or null when
 * nothing refused the input: an owner codec threw something other than a `SchemaValidationError`, which is
 * the codec's fault for the caller to report.
 */
export const decodeIssues = (error: unknown): SchemaIssue[] | null => {
  if (error instanceof SchemaValidationError) {
    return error.issues.slice(0, MAX_ISSUES);
  }
  return error instanceof AssertError ? schemaIssues(error.cause.errors) : null;
};

/** RFC 6901 JSON Pointer of an issue path; the empty string names the whole input. */
export const jsonPointer = (path: readonly (string | number)[]): string =>
  path.map((part) => `/${String(part).replaceAll('~', '~0').replaceAll('/', '~1')}`).join('');

/** The names of the fields a schema declares, at any depth. */
const declaredFields = (schema: unknown): string[] => {
  if (typeof schema !== 'object' || schema === null) {
    return [];
  }
  const { properties } = schema as { properties?: unknown };
  const declared = isRecord(properties) ? Object.keys(properties) : [];
  return [...declared, ...Object.values(schema).flatMap(declaredFields)];
};

/** An issue's pointer for a log: `*` stands for what its schema does not name, an index or a key that may be data. */
const declaredPointer = (schema: TSchema, path: SchemaIssue['path']): string => {
  const declared = new Set(declaredFields(schema));
  return jsonPointer(path.map((part) => (declared.has(String(part)) ? part : '*')));
};

/** The mistake of a value that breaks its schema, by its first issue: `<opening>: /items/0/total must be integer.` */
export const schemaMistake = (
  opening: string,
  schema: TSchema,
  [issue]: readonly SchemaIssue[]
): ProjectError => {
  const { code, message = 'does not match', path = [] } = issue ?? {};
  const say = (pointer: string, rule: string) => `${opening}: ${pointer || 'the whole value'} ${rule}.`;
  // A refinement's message is the project's own text, which may quote the value it refused.
  const logged = say(declaredPointer(schema, path), code === 'custom' ? 'breaks a rule of its own' : message);
  return new ProjectError(say(jsonPointer(path), message), { logged });
};

/** Throws the mistake of a value the project's own code gave, when its schema refuses it. */
export const refuseMismatch = (opening: string, schema: TSchema, value: unknown): void => {
  if (!admitsValue(schema, value)) {
    throw schemaMistake(opening, schema, schemaIssues(Value.Errors(schema, value)));
  }
};
