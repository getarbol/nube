/**
 * TypeBox's `Value`, as Nube runs it: every module that checks, defaults or decodes a value imports it from
 * here, so TypeBox is configured before its first check. Validation is interpreted, never generated as code at
 * runtime, which Workers refuse and Nube never does; the formats Nube has always checked keep their RFC validators; and
 * a format reads at most 8 KiB of text.
 */
import { fullFormats } from 'ajv-formats/dist/formats.js';
import { Type } from 'typebox';
import type { TSchema } from 'typebox';
import { Format } from 'typebox/format';
import { Settings } from 'typebox/system';
import { HasCodec, Value } from 'typebox/value';

import { isRecord } from '../internal/checks';
import { mapOf, schemasIn } from './bundle';
import { declaresDefault, preparedSchema } from './prepared';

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
      : typeof validator === 'function' && (validator as (input: string) => unknown)(text) === true
  );
}
// TypeBox's own formats (hostname, ipv4, url, …) keep its validators, behind the same bound.
for (const [name, check] of Format.Entries()) {
  Format.Set(name, (text) => text.length <= MAX_FORMAT_LENGTH && check(text));
}

/** Each schema as `Value.Default` takes it, copied once. */
const fillable = new WeakMap<object, unknown>();
/**
 * A schema as `Value.Default` takes it. Of a map it fills in only a value that has a default itself, not the fields of one, so
 * a map is here an object whose every key holds that value. Where other keys are open, it throws at the boolean that says so.
 */
const toFill = (schema: unknown): unknown => {
  if (!isRecord(schema)) {
    return schema;
  }
  const known = fillable.get(schema);
  if (known) {
    return known;
  }
  const { additionalProperties: others, patternProperties: _patterns, ...rules } = schema;
  const map = mapOf(schema);
  if (map && others === false) {
    const [pattern, held] = map;
    // A union is filled in as the first of its choices that takes the value, so this one still refuses the keys the map does.
    const filled = Type.Object(
      {},
      {
        ...rules,
        propertyNames: Type.String({ pattern }),
        additionalProperties: toFill(held) as TSchema,
      }
    );
    fillable.set(schema, filled);
    return filled;
  }
  const changes = {
    ...schemasIn(schema, toFill),
    ...(map && others === true ? { additionalProperties: Type.Unknown() } : {}),
  };
  const copy = Object.keys(changes).length ? Type.With(schema as TSchema, changes) : schema;
  fillable.set(schema, copy);
  return copy;
};
/** Fills a copy of a value with the defaults its schema declares. */
export const fillDefaults = (schema: TSchema, copy: unknown): unknown =>
  declaresDefault(schema) ? Value.Default(toFill(schema) as TSchema, copy) : copy;

const codecs = new WeakMap<object, boolean>();
/** Whether a schema or one below it has a codec, which TypeBox looks for in all of it. */
export const hasCodec = (schema: TSchema): boolean => {
  const answer = codecs.get(schema) ?? HasCodec(schema);
  codecs.set(schema, answer);
  return answer;
};

const isTemporal = (held: object): boolean =>
  Object.prototype.toString.call(held).startsWith('[object Temporal.');

export const datesAsText = (held: unknown): unknown => {
  if (Array.isArray(held)) {
    return held.map(datesAsText);
  }
  if (typeof held !== 'object' || held === null) {
    return held;
  }
  if (isTemporal(held)) {
    return String(held);
  }
  return isRecord(held)
    ? Object.fromEntries(Object.entries(held).map(([name, child]) => [name, datesAsText(child)]))
    : held;
};
/** A value of the project's code as JSON carries it: each `Temporal` date as its text. */
export const inJson = (schema: TSchema, value: unknown): unknown =>
  hasCodec(schema) ? datesAsText(value) : value;

/** Whether a schema admits a value, as `Value.Check` answers and sooner. `Value.Errors` says why one is refused. */
export const admitsValue = (schema: TSchema, value: unknown): boolean =>
  Value.Check(preparedSchema(schema), value);

export { DecodeUnsafe, AssertError } from 'typebox/value';
export { Value };
