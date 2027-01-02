/**
 * What a caller sends against what a handler receives: a default may be left out, and a codec is sent as its
 * source.
 */
import type { Static, TArray, TCodec, TObject, TOptional, TProperties, TSchema, TUnion } from 'typebox';
import { Memory } from 'typebox/system';

import type { JsonSchema } from './bundle';
import { copyTree, readFields } from './json-schema';

export { SchemaValidationError } from './issues';
export type { SchemaIssue } from './issues';

/** Defaults are optional on input and materialized before domain execution. */
type InputKeys<P extends TProperties> = {
  [K in keyof P]: P[K] extends { default: unknown } | TOptional<TSchema> ? K : never;
}[keyof P];
/**
 * The type a schema accepts on the wire: a field that is optional or has a default may be omitted, and a
 * codec's field is sent as its source.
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
 * The schema with a default, which its type knows: the caller may leave the field out, and the handler always
 * receives it.
 *
 * @example
 *   const input = { status: withDefault(NoteStatus, 'open') };
 *
 * @see [docs/guides/schemas-and-validation.md](https://github.com/getarbol/nube/blob/main/docs/guides/schemas-and-validation.md#defaults-codecs-and-rules-of-your-own)
 */
export const withDefault = <S extends TSchema, const D>(
  /** The field's schema. */
  schema: S,
  /** What the handler receives when the caller leaves the field out. */
  value: D,
): S & { default: D } =>
  // Memory keeps what TypeBox hides on a schema, such as a refinement or a codec.
  Memory.Update(schema, {}, { default: value }) as S & { default: D };

/** Whether a schema, or any below it, declares a default: what makes the wire form differ from it. */
const holdsDefaults = (node: unknown): boolean =>
  typeof node === 'object' &&
  node !== null &&
  (Object.hasOwn(node, 'default') || Object.values(node).some(holdsDefaults));
/** The same object, where a property with a default is no longer required. */
const optionalDefaults = (node: JsonSchema): JsonSchema => {
  const properties = readFields(node, 'properties');
  const isNeeded = (name: string) => !Object.hasOwn(readFields(properties, name), 'default');
  return Array.isArray(node.required) ? { ...node, required: node.required.filter(isNeeded) } : node;
};
/** An input schema as callers send it, for the documents that publish it: a field with a default is optional. */
export const wireInput = (schema: TSchema): TSchema =>
  holdsDefaults(schema) ? (copyTree(schema, optionalDefaults) as TSchema) : schema;
