/**
 * TypeBox's `Value`, configured before its first check: interpreted, since Workers refuse generated code, and
 * with Nube's formats.
 */
import { fullFormats } from 'ajv-formats/dist/formats.js';
import { Type } from 'typebox';
import type { TSchema } from 'typebox';
import { Format } from 'typebox/format';
import { Settings } from 'typebox/system';
import { DecodeUnsafe, HasCodec, UnionPrioritySort, Value } from 'typebox/value';

import { isRecord } from '../internal/checks';
import { changeSchemas, readMap } from './bundle';
import type { JsonSchema } from './bundle';
import { declaresDefault, preparedSchema } from './prepared';
import { applyWriters, stops } from './writer';
import type { GuideIssue } from './writer';

export { Value } from 'typebox/value';

/** The field issues an `INVALID_INPUT` failure carries at most. */
export const MAX_ISSUES = 10;
/** The most errors one check builds, of which a refused union has one for each field of each of its choices. */
const MAX_ERRORS = 1000;
/** The longest text a format reads; longer text is refused before its validator runs. */
const MAX_FORMAT_LENGTH = 8192;
/** The formats Nube documents, checked by the maintained RFC validators it has always used. */
const RFC_FORMATS = ['date', 'time', 'date-time', 'email', 'uuid', 'uri'] as const;

Settings.Set({ useAcceleration: false, maxErrors: MAX_ERRORS });
for (const name of RFC_FORMATS) {
  const format = fullFormats[name];
  const validator = typeof format === 'object' && !(format instanceof RegExp) ? format.validate : format;
  Format.Set(name, (text) =>
    validator instanceof RegExp
      ? validator.test(text)
      : typeof validator === 'function' && (validator as (input: string) => unknown)(text) === true,
  );
}
// TypeBox's own formats (hostname, ipv4, url, …) keep its validators, behind the same bound.
for (const [name, check] of Format.Entries()) {
  Format.Set(name, (text) => text.length <= MAX_FORMAT_LENGTH && check(text));
}

/** A copy of a schema where a map is an object whose every key holds its value. */
const copyToFill = (schema: JsonSchema): unknown => {
  const { additionalProperties: others, patternProperties: _patterns, ...rules } = schema;
  const map = readMap(schema);
  if (map && others === false) {
    const [pattern, held] = map;
    // A union is filled in as the first of its choices that takes the value, so this one still refuses the keys the map does.
    return Type.Object(
      {},
      {
        ...rules,
        propertyNames: Type.String({ pattern }),
        additionalProperties: toFill(held) as TSchema,
      },
    );
  }
  const changes = {
    ...changeSchemas(schema, toFill),
    ...(map && others === true ? { additionalProperties: Type.Unknown() } : {}),
  };
  return Object.keys(changes).length > 0 ? Type.With(schema as TSchema, changes) : schema;
};
/** Each schema as `Value.Default` takes it, copied once. */
const fillable = new WeakMap<object, unknown>();
/** A schema as `Value.Default` takes it. */
const toFill = (schema: unknown): unknown => {
  if (!isRecord(schema)) {
    return schema;
  }
  const filled = fillable.get(schema) ?? copyToFill(schema);
  fillable.set(schema, filled);
  return filled;
};
/** Fills a copy of a value with the defaults its schema declares. */
export const fillDefaults = (schema: TSchema, copy: unknown): unknown =>
  declaresDefault(schema) ? Value.Default(toFill(schema) as TSchema, copy) : copy;

/** Each schema with the choices of its unions from the narrowest to the widest, as TypeBox reads them. */
const sorted = new WeakMap<TSchema, TSchema>();
const sortUnions = (schema: TSchema): TSchema => {
  const answer = sorted.get(schema) ?? UnionPrioritySort(schema);
  sorted.set(schema, answer);
  return answer;
};
/** Whether TypeBox is reading a sorted schema now: a codec may read another one with `readSchema`. */
let isReadingSorted = false;
/**
 * Gives a reader of TypeBox a schema whose unions are sorted once. By itself TypeBox sorts them in every
 * call, which took longer than all the rest of a request. A project that turned the sorting off keeps it
 * off.
 */
const readSorted = (schema: TSchema, callTypeBox: (schema: TSchema) => unknown): unknown => {
  if (isReadingSorted) {
    return callTypeBox(sortUnions(schema));
  }
  if (!Settings.Get().unionPrioritySort) {
    return callTypeBox(schema);
  }
  const ready = sortUnions(schema);
  isReadingSorted = true;
  Settings.Set({ unionPrioritySort: false });
  try {
    return callTypeBox(ready);
  } finally {
    Settings.Set({ unionPrioritySort: true });
    isReadingSorted = false;
  }
};

/** Runs the codecs of a schema over a value that it admits, in place. */
export const runCodecs = (schema: TSchema, value: unknown): unknown =>
  readSorted(schema, (ready) => DecodeUnsafe({}, ready, value));

/**
 * A copy of a value without the keys its schema does not admit. TypeBox 1.4 throws where a map holds a list,
 * which is how PHP writes an empty one. The value stays as it came then, so the check refuses it and names
 * the field.
 */
export const withoutUnknownKeys = (schema: TSchema, input: unknown): unknown => {
  try {
    return readSorted(schema, (ready) => Value.Clean(ready, Value.Clone(input)));
  } catch {
    return Value.Clone(input);
  }
};

const codecs = new WeakMap<object, boolean>();
/** Whether a schema or one below it has a codec, which TypeBox looks for in all of it. */
export const hasCodec = (schema: TSchema): boolean => {
  const answer = codecs.get(schema) ?? HasCodec(schema);
  codecs.set(schema, answer);
  return answer;
};

const isTemporal = (held: object): held is { toJSON: () => string } =>
  String(Reflect.get(held, Symbol.toStringTag)).startsWith('Temporal.');

export const datesAsText = (held: unknown): unknown => {
  if (Array.isArray(held)) {
    return held.map(datesAsText);
  }
  if (!isRecord(held)) {
    return held;
  }
  if (isTemporal(held)) {
    return held.toJSON();
  }
  if (held instanceof Date) {
    return Temporal.Instant.fromEpochMilliseconds(held.getTime()).toJSON();
  }
  return Object.fromEntries(Object.entries(held).map(([name, child]) => [name, datesAsText(child)]));
};
/** A value of the project's code as JSON carries it: each date as its text. */
export const inJson = (schema: TSchema, value: unknown): unknown =>
  hasCodec(schema) ? datesAsText(value) : value;
/** The same of an answer, with each part that a guide writes as the guide asks for it, and what it lacks. */
export const writeAnswer = (schema: TSchema, value: unknown): { json: unknown; issues: GuideIssue[] } => {
  const { json, notes } = applyWriters(schema, value);
  return { json: inJson(schema, json), issues: notes.filter(stops) };
};

/**
 * Whether a schema admits a value, as `Value.Check` answers and sooner. `Value.Errors` says why one is
 * refused.
 */
export const admitsValue = (schema: TSchema, value: unknown): boolean =>
  Value.Check(preparedSchema(schema), value);

export { AssertError } from 'typebox/value';
