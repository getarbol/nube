/** Turns a refused decode into the field issues of `INVALID_INPUT`, each with its path from the input's root. */
import type { TSchema } from 'typebox';
import type { TLocalizedValidationError } from 'typebox/error';

import { isRecord, logged as description, ProjectError } from '../internal/checks';
import type { ErrorDescription } from '../observability/diagnostics';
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
  readonly #schema: TSchema | undefined;
  constructor(
    issues: SchemaIssue[],
    /** What the value should have been, by which a log names the fields it declares. */
    schema?: TSchema,
  ) {
    super(issues[0]?.message ?? 'The input does not match its schema.');
    this.name = 'SchemaValidationError';
    this.issues = issues;
    this.#schema = schema;
  }
  /** The fields to correct, for a log. */
  get [description](): Pick<ErrorDescription, 'fields'> {
    const schema = this.#schema;
    return schema
      ? {
          fields: declaredPointers(
            schema,
            this.issues.map(({ path }) => path),
          ),
        }
      : {};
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
 * Whether an error only repeats the one before it. The members of an intersection say which fields they
 * declare when they admit the value: when one refuses a field, every field is taken for one that none
 * declares.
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

/** What a schema refuses of a value, or nothing. */
export const valueIssues = (schema: TSchema, value: unknown): SchemaIssue[] =>
  admitsValue(schema, value) ? [] : schemaIssues(Value.Errors(schema, value));

/** The issues of a refused decode, at most `MAX_ISSUES`, or null when a codec threw something of its own. */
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

/**
 * The pointers of issues for a log, each once: `*` stands for what the schema does not name, an index or a
 * key that may be data.
 */
export const declaredPointers = (
  schema: TSchema,
  paths: readonly (readonly (string | number)[])[],
): string[] => {
  const declared = new Set(declaredFields(schema));
  const pointers = paths.map((path) =>
    jsonPointer(path.map((part) => (declared.has(String(part)) ? part : '*'))),
  );
  return [...new Set(pointers)];
};

/**
 * The mistake of a value that breaks its schema, by its first issue: `<opening>: /items/0/total must be
 * integer.`
 */
export const schemaMistake = (
  opening: string,
  schema: TSchema,
  [issue]: readonly SchemaIssue[],
): ProjectError => {
  const { code, message = 'does not match', path = [] } = issue ?? {};
  const say = (pointer: string, rule: string) => `${opening}: ${pointer || 'the whole value'} ${rule}.`;
  // A refinement's message is the project's own text, which may quote the value it refused.
  const [declared = ''] = declaredPointers(schema, [path]);
  const logged = say(declared, code === 'custom' ? 'breaks a rule of its own' : message);
  return new ProjectError(say(jsonPointer(path), message), { logged });
};

/** Throws the mistake of a value the project's own code gave, when its schema refuses it. */
export const refuseMismatch = (opening: string, schema: TSchema, value: unknown): void => {
  const issues = valueIssues(schema, value);
  if (issues.length > 0) {
    throw schemaMistake(opening, schema, issues);
  }
};
