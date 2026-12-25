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
import { Value } from 'typebox/value';

import { isRecord } from '../internal/checks';
import { mapOf, schemasIn } from './bundle';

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
 * A schema as `Value.Default` takes it: it reads what a map's other keys hold as a schema, and throws where a boolean says
 * whether there may be any, which only the check has to know.
 */
const toFill = (schema: unknown): unknown => {
  if (!isRecord(schema)) {
    return schema;
  }
  const known = fillable.get(schema);
  if (known) {
    return known;
  }
  const { additionalProperties: others } = schema;
  const isStated = mapOf(schema) !== undefined && typeof others === 'boolean';
  const changes = {
    ...schemasIn(schema, toFill),
    ...(isStated ? { additionalProperties: others ? Type.Unknown() : Type.Never() } : {}),
  };
  const copy = Object.keys(changes).length ? Type.With(schema as TSchema, changes) : schema;
  fillable.set(schema, copy);
  return copy;
};
/** Fills a copy of a value with the defaults its schema declares. */
export const fillDefaults = (schema: TSchema, copy: unknown): unknown =>
  Value.Default(toFill(schema) as TSchema, copy);

export { DecodeUnsafe, HasCodec, AssertError } from 'typebox/value';
export { Value };
