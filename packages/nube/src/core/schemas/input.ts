/**
 * What a caller sends against what a handler receives: a field with a default may be left out, and a codec's field is
 * sent as its source. TypeBox's own `Type.Codec` and `Type.Refine` decode and refine; Nube adds only the default's type.
 */
import type { Static, TArray, TCodec, TObject, TOptional, TProperties, TSchema, TUnion } from 'typebox';
import { Memory } from 'typebox/system';

import type { SchemaKeywords } from './json-schema';

export { SchemaValidationError } from './issues';
export type { SchemaIssue } from './issues';

/** Defaults are optional on input and materialized before domain execution. */
type InputKeys<P extends TProperties> = {
  [K in keyof P]: P[K] extends { default: unknown } | TOptional<TSchema> ? K : never;
}[keyof P];
/**
 * The type a schema accepts on the wire: a field that is optional or has a default may be omitted, and a codec's field is
 * sent as its source.
 */
export type SchemaInput<S extends TSchema, Depth extends unknown[] = []> = Depth['length'] extends 6
  ? Static<S>
  : S extends TCodec<infer W>
    ? SchemaInput<W, [...Depth, unknown]>
    : S extends TObject<infer P>
      ? { [K in Exclude<keyof P, InputKeys<P>>]: SchemaInput<P[K], [...Depth, unknown]> } & {
          [K in InputKeys<P>]?: SchemaInput<P[K], [...Depth, unknown]>;
        }
      : S extends TArray<infer I>
        ? SchemaInput<I, [...Depth, unknown]>[]
        : S extends TUnion<infer U>
          ? SchemaInput<U[number], [...Depth, unknown]>
          : Static<S>;

/**
 * The schema with a default, which its type knows: the caller may leave the field out, and the handler always receives it.
 *
 * @see [docs/guides/schemas-and-validation.md](https://github.com/getarbol/nube/blob/main/docs/guides/schemas-and-validation.md#defaults-codecs-and-rules-of-your-own)
 * @example
 * const input = { status: withDefault(NoteStatus, 'open') };
 */
export const withDefault = <S extends TSchema, const D>(
  /** The field's schema. */
  schema: S,
  /** What the handler receives when the caller leaves the field out. */
  value: D
): S & { default: D } =>
  // Memory keeps what TypeBox hides on a schema, such as a refinement or a codec.
  Memory.Update(schema, {}, { default: value }) as S & { default: D };

/** Whether a schema, or any below it, declares a default: what makes the wire form differ from it. */
const holdsDefaults = (node: unknown): boolean => {
  if (!node || typeof node !== 'object') {
    return false;
  }
  if (Object.hasOwn(node, 'default')) {
    return true;
  }
  return Object.values(node).some(holdsDefaults);
};
/** A JSON copy of a schema where a property with a default is no longer required. */
const optionalDefaults = (node: unknown): unknown => {
  if (Array.isArray(node)) {
    return node.map(optionalDefaults);
  }
  if (!node || typeof node !== 'object') {
    return node;
  }
  const copy: Record<string, unknown> = Object.fromEntries(
    Object.entries(node).map(([key, value]) => [key, optionalDefaults(value)])
  );
  const { properties } = node as SchemaKeywords;
  if (properties && Array.isArray(copy.required)) {
    copy.required = copy.required.filter((name: string) => !Object.hasOwn(properties[name] ?? {}, 'default'));
  }
  return copy;
};
/** An input schema as callers send it, for the documents that publish it: a field with a default is optional. */
export const wireInput = (schema: TSchema): TSchema => {
  if (!holdsDefaults(schema)) {
    return schema;
  }
  return optionalDefaults(schema) as TSchema;
};
