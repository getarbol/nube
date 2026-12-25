/**
 * Turns a refused decode into field issues whose paths start at the input's root, as the INVALID_INPUT
 * failure carries them: each of TypeBox's errors at its value's path, a missing or unexpected property at its
 * own, a refused union as one issue and a refinement's message at the value it refines. A value the project's own code
 * gave is no input to refuse: its first issue is the `ProjectError` that says which field to correct.
 */
import type { TSchema } from 'typebox';
import type { TLocalizedValidationError } from 'typebox/error';

import { ProjectError, isRecord } from '../internal/checks';
import { pointerSegments } from './json-schema';
import { AssertError, Value } from './typebox';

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
/** Every issue of a refused value, as `readSchema` throws it and `checkSchema` returns it. */
export class SchemaValidationError extends TypeError {
  /** Every issue of the refused value; the error's message is the first one's. */
  readonly issues: SchemaIssue[];
  constructor(issues: SchemaIssue[]) {
    super(issues[0]?.message ?? 'The input does not match its schema.');
    this.name = 'SchemaValidationError';
    this.issues = issues;
  }
}

/** Field issues for TypeBox's errors, in their order. */
export const schemaIssues = (errors: readonly TLocalizedValidationError[]): SchemaIssue[] => {
  const unions = errors
    .filter((error) => error.keyword === 'anyOf')
    .map(({ schemaPath }) => `${schemaPath}/anyOf/`);
  const issues: SchemaIssue[] = [];
  for (const error of errors) {
    if (unions.some((union) => error.schemaPath.startsWith(union))) {
      continue;
    }
    const path = pointerSegments(error.instancePath);
    if (error.keyword === 'required') {
      for (const name of error.params.requiredProperties) {
        issues.push({ code: 'invalid_input', message: 'must be present', path: [...path, name] });
      }
    } else if (error.keyword === 'additionalProperties') {
      for (const name of error.params.additionalProperties) {
        issues.push({ code: 'invalid_input', message: 'must not be present', path: [...path, name] });
      }
    } else if (error.keyword === '~refine') {
      issues.push({ code: 'custom', message: error.params.message, path });
    } else if (!(error.keyword === 'boolean' && error.schemaPath.endsWith('/additionalProperties'))) {
      // An unexpected property is refused twice, by `additionalProperties` and by its `false` schema.
      issues.push({ code: 'invalid_input', message: error.message, path });
    }
  }
  return issues;
};

/**
 * The issues of a refused decode, at most `limit`, each with its path from the input's root, or null when
 * nothing refused the input: an owner codec threw something other than a `SchemaValidationError`, which is
 * the codec's fault for the caller to report.
 */
export const decodeIssues = (error: unknown, limit = Number.POSITIVE_INFINITY): SchemaIssue[] | null => {
  if (error instanceof SchemaValidationError) {
    return error.issues.slice(0, limit);
  }
  if (error instanceof AssertError) {
    return schemaIssues(error.cause.errors).slice(0, limit);
  }
  return null;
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
  return new ProjectError(
    say(jsonPointer(path), message),
    // A refinement's message is the project's own text, which may quote the value it refused.
    say(declaredPointer(schema, path), code === 'custom' ? 'breaks a rule of its own' : message)
  );
};

/** Throws the mistake of a value the project's own code gave, when its schema refuses it. */
export const refuseMismatch = (opening: string, schema: TSchema, value: unknown): void => {
  if (!Value.Check(schema, value)) {
    throw schemaMistake(opening, schema, schemaIssues(Value.Errors(schema, value)));
  }
};
