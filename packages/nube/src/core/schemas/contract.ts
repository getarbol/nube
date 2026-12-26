/**
 * The schema a contract states for what it takes or answers: a TypeBox type, or the fields of an object. An object admits
 * the fields it declares and no other, at any depth, so a column nobody meant to publish never reaches a caller and a
 * field a caller invents never reaches the project's code. One that admits others says so with `additionalProperties`.
 */
import { StringKey, Type } from 'typebox';
import type { TObject, TProperties, TSchema } from 'typebox';

import { isRecord, refuse } from '../internal/checks';
import { ANY_KEY, mapOf, schemasIn, walkSchema } from './bundle';
import type { JsonSchema } from './bundle';

/** The keywords that say what a value is. In a record of fields, each is the name of one and holds its schema. */
const SHAPES = ['type', 'enum', 'const', '$ref', 'anyOf', 'oneOf', 'allOf'] as const;
/**
 * A TypeBox type, by what one shows: TypeScript refuses what shows none of it, such as a text, a function that was not
 * called or fields with no `t.Object`. All of it is optional, so a helper that is generic in its fields compiles. It leaves
 * `enum` out: with any type of it here, the compiler reads the values of a `t.Enum` written in the contract as any text.
 */
export interface TypeBoxType extends Partial<
  Record<Exclude<(typeof SHAPES)[number], 'const' | 'enum'>, string | readonly unknown[]>
> {
  readonly '~kind'?: string;
  readonly '~unsafe'?: unknown;
  /** The one value a `t.Literal` takes, whatever its type. */
  readonly const?: unknown;
  /** What another library's schema shows. */
  readonly '~standard'?: never;
}
/** A schema, or the fields of an object that admits no other. */
export type SchemaOrFields = TypeBoxType | Readonly<Record<string, TypeBoxType>>;
/** The schema a contract's `input` or `output` stands for: itself, or the object of its fields. */
export type SchemaOf<S> = S extends { readonly '~kind': string } | { readonly '~unsafe': unknown }
  ? S
  : S extends TProperties
    ? TObject<S>
    : never;
/**
 * Whether something is a schema: a TypeBox type, or JSON Schema that says what a value is, as the copy of a type that
 * `{ ...Note, description }` makes does. Fields alone say nothing, and another library's schema is none of ours.
 */
const isSchema = (candidate: unknown): candidate is TSchema =>
  isRecord(candidate) &&
  !('~standard' in candidate) &&
  ('~kind' in candidate ||
    '~unsafe' in candidate ||
    SHAPES.some((keyword) => keyword in candidate && !isRecord(candidate[keyword])));

/** The keywords whose schemas say more of the value their node speaks of, rather than of one inside it. */
const PARTS = ['allOf', 'anyOf', 'oneOf'] as const;

/** Whether a node declares fields of its own, by their names or by a pattern. */
const declaresFields = (node: JsonSchema): boolean =>
  isRecord(node.properties) || isRecord(node.patternProperties);
/** Whether several schemas declare a node's fields: an intersection's members, or a choice beside fields of its own. */
const isComposed = (node: JsonSchema): boolean =>
  Array.isArray(node.allOf) ||
  (declaresFields(node) && (Array.isArray(node.anyOf) || Array.isArray(node.oneOf)));

/** What closes a node to the fields it does not declare; nothing for one that says it itself or declares no field. */
const closure = (node: JsonSchema): JsonSchema => {
  if (node.additionalProperties !== undefined || node.unevaluatedProperties !== undefined) {
    return {};
  }
  if (isComposed(node)) {
    // Each part declares only its own fields: only the whole knows which one no part does.
    return { unevaluatedProperties: false };
  }
  return node.type === 'object' && declaresFields(node) ? { additionalProperties: false } : {};
};
/** A map of any key, whose every value is checked. TypeBox's own pattern leaves out a key with a line break. */
const everyKey = (node: JsonSchema): JsonSchema => {
  const [pattern, held] = mapOf(node) ?? [];
  return pattern === StringKey ? { patternProperties: { [ANY_KEY]: held } } : {};
};

/** The names of the fields a schema declares, itself or in its parts. */
const fieldNames = (schema: unknown): string[] => {
  if (!isRecord(schema)) {
    return [];
  }
  const parts = PARTS.flatMap((keyword) => (Array.isArray(schema[keyword]) ? schema[keyword] : []));
  return [...Object.keys(isRecord(schema.properties) ? schema.properties : {}), ...parts.flatMap(fieldNames)];
};
/** The names of the fields that several parts of a node declare: none of them says all that the field holds. */
const sharedFields = ({ properties, allOf, anyOf, oneOf }: JsonSchema): string[] => {
  const parts = [{ properties }, ...(Array.isArray(allOf) ? allOf : []), { anyOf }, { oneOf }];
  const names = parts.flatMap((part) => [...new Set(fieldNames(part))]);
  return names.filter((name, index) => names.indexOf(name) < index);
};

/** The part of an intersection a named schema is: open to the fields of the others, and so not the one its `$id` names, unless it closes itself. */
const unnamed = (schema: unknown): unknown => {
  if (!isRecord(schema) || schema.$id === undefined || schema.additionalProperties === false) {
    return schema;
  }
  const { $id: _name, ...kept } = Object.getOwnPropertyDescriptors(schema);
  return Object.defineProperties({}, kept);
};

/** The definitions of a recursive schema that an intersection in it adds fields to. */
const extendedDefinitions = (schema: JsonSchema): ReadonlySet<unknown> => {
  const extended = new Set<unknown>();
  walkSchema(schema, '', (node) => {
    const parts = isRecord(node) && Array.isArray(node.allOf) ? node.allOf : [];
    for (const part of parts.filter(isRecord)) {
      extended.add(part.$ref);
    }
  });
  return extended;
};

/** Every schema already closed: several operations share a schema, and it is copied once. */
const closures = new WeakMap<object, unknown>();

/**
 * A schema with every object in it closed, or itself when nothing in it was open. A part of a whole stays open to the
 * fields of the others: `partial` names those that several parts declare, which each keeps as it wrote them.
 */
const closed = (schema: unknown, partial?: readonly string[]): unknown => {
  if (!isRecord(schema)) {
    return schema;
  }
  const known = partial ? undefined : closures.get(schema);
  if (known) {
    return known;
  }
  const extended = schema.$defs === undefined ? undefined : extendedDefinitions(schema);
  const split = partial || isComposed(schema) ? [...(partial ?? []), ...sharedFields(schema)] : undefined;
  const below = schemasIn(schema, (child, keyword, name = '') => {
    if (keyword === 'not' || (keyword === 'properties' && split?.includes(name))) {
      return child;
    }
    if (split && PARTS.some((part) => part === keyword)) {
      return unnamed(closed(child, split));
    }
    return closed(child, keyword === '$defs' && extended?.has(name) ? [] : undefined);
  });
  const changes = { ...below, ...everyKey({ ...schema, ...below }), ...(partial ? {} : closure(schema)) };
  // TypeBox's own copy keeps what it hides from JSON: an optional field's mark, a codec, a rule of the project.
  const copy = Object.keys(changes).length ? Type.With(schema as TSchema, changes) : schema;
  if (!partial) {
    closures.set(schema, copy);
  }
  return copy;
};

/**
 * The schema a contract states, closed as `SchemaOf` types it: no fields is an object that admits none. Something that is
 * neither, such as a text, stays as it is for `refuseMisplaced` to name.
 */
export const schemaOf = (declared: SchemaOrFields): TSchema =>
  closed(
    isSchema(declared) || !isRecord(declared)
      ? declared
      : Type.Object(declared, { additionalProperties: false })
  ) as TSchema;

/**
 * The paths of what is no schema in one. JSON Schema that a project writes itself below a `t.Unsafe` need say nothing, nor
 * what a `t.Never` excludes, which is everything.
 */
const misplaced = (schema: unknown, root: string): string[] => {
  const paths: string[] = [];
  walkSchema(schema, root, (node, path, parent) => {
    const isExpected = parent === undefined || ('~kind' in parent && !('not' in parent));
    if (typeof node !== 'boolean' && !isSchema(node) && isExpected) {
      paths.push(path);
    }
  });
  return paths;
};

/**
 * Refuses a declaration that holds something else where a schema goes: a text, a constructor, a schema of another library
 * or fields with no `t.Object` around them. None of them says what to check, nor what to publish.
 */
export const refuseMisplaced = (declaration: string, schemas: Record<string, unknown>): void => {
  const paths = Object.entries(schemas).flatMap(([place, schema]) => misplaced(schema, place));
  refuse(
    paths.length,
    `${declaration}: ${paths.join(', ')} ${paths.length === 1 ? 'is no schema' : 'are no schemas'}. Write a TypeBox type, such as t.String(), or t.Object({ … }) around nested fields.`
  );
};
