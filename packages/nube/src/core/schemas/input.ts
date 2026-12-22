/**
 * Input codecs on TypeBox's own: a default, a normalizer, a transform, an inspection, a refinement and a pipe
 * are each a native `Type.Codec` or `Type.Refine`, so every check and decode (`decodeSchema`, `readSchema`, an
 * operation's input) runs them, and the schema publishes as the JSON Schema of what the wire sends.
 */
import { Type as t } from 'typebox';
import type {
  Static,
  TCodec,
  TSchema,
  TObject,
  TProperties,
  TArray,
  TUnion,
  TOptional,
  TLiteral,
} from 'typebox';
import { Memory } from 'typebox/system';

import { carriedErrors, carriedIssues } from './issues';
import type { SchemaIssue } from './issues';
import type { SchemaKeywords } from './json-schema';
import { holdsSecrets } from './secrets';
import { DecodeUnsafe, HasCodec, Value } from './typebox';

export { SchemaValidationError } from './issues';
export type { SchemaIssue } from './issues';

/** Defaults are optional on input and materialized before domain execution. */
type InputKeys<P extends TProperties> = {
  [K in keyof P]: P[K] extends { default: unknown } | TOptional<TSchema> ? K : never;
}[keyof P];
/**
 * The type a schema accepts on the wire: a field that is optional or has a default may be omitted, and a
 * codec's field (`normalizeSchema`, `transformSchema`, `pipeSchema`) is sent as its source.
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

/** The schema with `options` added, keeping what TypeBox keeps hidden on it (a refinement, a codec). */
const annotate = <S extends TSchema, const O extends Record<string, unknown>>(schema: S, options: O): S & O =>
  Memory.Update(schema, {}, options) as S & O;

/** A copy of a value decoded through a schema's codecs: a check never changes the value it checks. */
const decoded = (schema: TSchema, value: unknown): unknown => {
  if (!HasCodec(schema)) {
    return value;
  }
  return DecodeUnsafe({}, schema, Value.Clone(value));
};

/** A native codec that decodes with `decode`; encoding is the identity, since Nube never encodes input. */
const codecOf = <S extends TSchema, O>(source: S, decode: (value: Static<S>) => O): TCodec<S, O> =>
  t
    .Codec(source)
    .Decode((wire) => decode(wire as Static<S>))
    .Encode((plain) => plain as never);

/**
 * The literals of a union, as TypeBox types its members: one per value of a tuple, or for an array of unknown
 * length one literal of every value it may hold.
 */
type LiteralMembers<V extends readonly (string | number | boolean)[]> = number extends V['length']
  ? [TLiteral<V[number]>]
  : { -readonly [K in keyof V]: TLiteral<V[K]> };
/** A union of literals: `LiteralUnion(['open', 'done'])`, or the values of a list, `LiteralUnion(ids)`. */
export const LiteralUnion = <const V extends readonly (string | number | boolean)[]>(values: V) =>
  t.Union(values.map((literal: V[number]) => t.Literal(literal))) as TUnion<LiteralMembers<V>>;
/** The schema with a default that decoding applies when the field is absent, so the wire may omit it. */
export const defaultSchema = <S extends TSchema, const D>(schema: S, value: D): S & { default: D } =>
  annotate(schema, { default: value });
/** A strict object: an operation's input refuses unknown keys, and `readSchema` drops them. */
export const StripObject = <P extends TProperties>(properties: P): TObject<P> =>
  t.Object(properties, { additionalProperties: false });
/** The object, refusing unknown keys in an operation's input; `readSchema` drops them. */
export const StrictObject = <S extends TSchema>(schema: S): S =>
  annotate(schema, { additionalProperties: false });
/** The object, admitting and keeping unknown keys, `readSchema` included. */
export const LooseObject = <S extends TSchema>(schema: S): S =>
  annotate(schema, { additionalProperties: true });
/** The object with more properties, keeping how it treats unknown keys. */
export const ExtendObject = <P extends TProperties, Q extends TProperties>(
  schema: TObject<P>,
  properties: Q
): TObject<P & Q> =>
  t.Object({ ...schema.properties, ...properties } as P & Q, {
    additionalProperties: (schema as SchemaKeywords).additionalProperties as boolean | undefined,
  });

/** The text keywords a normalizer checks after it runs, so the wire may send a raw spelling. */
const TEXT_KEYWORDS = ['pattern', 'format', 'minLength', 'maxLength'] as const;
/** A text schema without its text keywords; any other schema as it is. */
const relaxed = (node: SchemaKeywords): SchemaKeywords => {
  if (node.type !== 'string') {
    return node;
  }
  const copy = Memory.Update(node, {}, {}) as SchemaKeywords;
  for (const keyword of TEXT_KEYWORDS) {
    Reflect.deleteProperty(copy, keyword);
  }
  return copy;
};

/** The schema without its text keywords, at its root and in a nullable union's text member. */
const rawText = (schema: SchemaKeywords): TSchema => {
  if (Array.isArray(schema.anyOf)) {
    return Memory.Update(schema, {}, { anyOf: schema.anyOf.map(relaxed) });
  }
  return relaxed(schema);
};

/** Reads a field through `normalize`. */
export const normalizeSchema = <S extends TSchema, O>(schema: S, normalize: (value: Static<S>) => O) => {
  const normalizes = (value: unknown) => Value.Check(schema, normalize(value as Static<S>));
  const source = t.Refine(
    rawText(schema),
    normalizes,
    () => 'The normalized value does not match its schema.'
  );
  return codecOf(source as unknown as S, normalize);
};
/** Decodes a field with `transform` once its value passes `schema`: the handler receives what it returns. */
export const transformSchema = <S extends TSchema, O>(schema: S, transform: (value: Static<S>) => O) =>
  codecOf(schema, transform);

/**
 * Refuses a canonical schema that marks a field `secret: true` when the wire schema it is read from marks
 * nothing: capture reads the value the wire schema checked, where that mark would protect nothing.
 */
const requireSecretsOnWire = (wire: TSchema, canonical: TSchema): void => {
  if (holdsSecrets(canonical) && !holdsSecrets(wire)) {
    throw new TypeError(
      'A canonical schema marks a field secret: true and the wire schema it is read from does not; mark the field where the wire carries it.'
    );
  }
};
/**
 * Admits a value as `source`, then checks and decodes the result as `target`: a wire shape read into its
 * canonical one, refused with the target's issues at their paths.
 */
export const pipeSchema = <S extends TSchema, O extends TSchema>(source: S, target: O) => {
  requireSecretsOnWire(source, target);
  const targetInput = (value: unknown) => Value.Default(target, decoded(source, value));
  const checked = t.Refine(
    source,
    // A value its source refuses is the source's to report.
    (candidate) => !Value.Check(source, candidate) || Value.Check(target, targetInput(candidate)),
    (candidate) => carriedErrors(Value.Errors(target, targetInput(candidate)))
  );
  const piped = codecOf(checked as unknown as S, (wire) =>
    DecodeUnsafe({}, target, Value.Default(target, wire))
  );
  return piped as TCodec<S, Static<O>>;
};
/** Runs `inspect` on a value the schema admits; every `addIssue` refuses the value with that issue. */
export const inspectSchema = <S extends TSchema>(
  schema: S,
  inspect: (value: Static<S>, context: { addIssue: (issue: SchemaIssue) => void }) => void
): S => {
  const issuesOf = (value: unknown) => {
    const issues: SchemaIssue[] = [];
    inspect(decoded(schema, value) as Static<S>, { addIssue: (issue) => issues.push(issue) });
    return issues;
  };
  const inspected = t.Refine(
    schema,
    (candidate) => issuesOf(candidate).length === 0,
    (candidate) => carriedIssues(issuesOf(candidate))
  ) as S;
  return inspected;
};
/**
 * Refuses a value the schema admits when `predicate` rejects it, with a `custom` issue whose message and path
 * `detail` gives (`Invalid value` at the field by default).
 */
export const refineSchema = <S extends TSchema>(
  schema: S,
  predicate: (value: Static<S>) => unknown,
  detail?: string | { message?: string; error?: string; path?: (string | number)[] }
): S =>
  inspectSchema(schema, (candidate, context) => {
    if (!predicate(candidate)) {
      context.addIssue({
        code: 'custom',
        message: typeof detail === 'string' ? detail : (detail?.message ?? detail?.error ?? 'Invalid value'),
        path: typeof detail === 'object' ? (detail.path ?? []) : [],
      });
    }
  });
/**
 * A URL, of at most `maxLength` characters when given, whose protocol (without its colon, such as `https`)
 * and, optionally, hostname match the given patterns.
 */
export const urlSchema = (options: { protocol: RegExp; hostname?: RegExp; maxLength?: number }) =>
  refineSchema(
    t.String({ format: 'uri', ...(options.maxLength ? { maxLength: options.maxLength } : {}) }),
    (candidate) => {
      try {
        const url = new URL(candidate);
        const allowed =
          options.protocol.test(url.protocol.slice(0, -1)) &&
          (!options.hostname || options.hostname.test(url.hostname));
        return allowed;
      } catch {
        return false;
      }
    }
  );

/** The schema an operation takes. */
export function inputSchema<S extends TSchema>(schema: S): S;
export function inputSchema<S extends TSchema, W extends TSchema>(schema: S, wire: W): TCodec<W, Static<S>>;
export function inputSchema<S extends TSchema, W extends TSchema>(schema: S, wire?: W) {
  if (!wire) {
    return schema;
  }
  return pipeSchema(wire, schema);
}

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
