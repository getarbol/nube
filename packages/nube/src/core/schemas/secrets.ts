/**
 * Secret fields: `secret: true` on a schema marks a value that capture never sends. `withoutSecrets` removes
 * what a schema marks from a value of that schema, at any depth.
 */
import type { TSchema } from 'typebox';

import { isRecord } from '../internal/checks';

/** A schema as this module reads it: its JSON keywords. */
type SchemaNode = Readonly<Record<string, unknown>>;
/** What one schema's tree holds, read once: schemas never change. */
interface SchemaTree {
  /** The definitions a `$ref` may name, by name: every `$id` and every `$defs` entry of the tree. */
  definitions: ReadonlyMap<string, readonly SchemaNode[]>;
  /** Whether any node of the tree carries `secret: true`. */
  secret: boolean;
}

/** What `visit` answers for a value that must not stay. */
const REMOVED = Symbol('nube.schema.removed');
/** Stands for a schema that says nothing about a value, such as an unknown key of a loose object. */
const UNDESCRIBED: SchemaNode = Object.freeze({});
/** Each schema's tree, read on first use. */
const trees = new WeakMap<object, SchemaTree>();
/** Each `patternProperties` key, compiled once: patterns come from schemas, which are finite. */
const patterns = new Map<string, RegExp>();

/** A keyword's value as a list of schemas. */
const schemaList = (value: unknown): readonly unknown[] => {
  if (!Array.isArray(value)) {
    return [];
  }
  return value;
};

/** A keyword's value as schemas by name. */
const schemaMap = (value: unknown): Readonly<Record<string, unknown>> => {
  if (!isRecord(value)) {
    return {};
  }
  return value;
};

/** The schemas directly below a schema, whichever keyword holds them. */
const childSchemas = (node: SchemaNode): readonly unknown[] => [
  ...Object.values(schemaMap(node.properties)),
  ...Object.values(schemaMap(node.patternProperties)),
  ...Object.values(schemaMap(node.$defs)),
  node.additionalProperties,
  node.additionalItems,
  ...[node.items].flat(),
  ...schemaList(node.anyOf),
  ...schemaList(node.oneOf),
  ...schemaList(node.allOf),
];

/** A schema's tree: what `$ref` may name in it, and whether it marks anything secret. */
const treeOf = (schema: object): SchemaTree => {
  const known = trees.get(schema);
  if (known) {
    return known;
  }
  const definitions = new Map<string, SchemaNode[]>();
  /** Adds one more definition of a name; two of one name both apply. */
  const define = (name: string, node: SchemaNode) => {
    definitions.set(name, [...(definitions.get(name) ?? []), node]);
  };
  let secret = false;
  const seen = new Set<object>();
  const pending: unknown[] = [schema];
  while (pending.length > 0) {
    const node: unknown = pending.pop();
    if (!isRecord(node) || seen.has(node)) {
      continue;
    }
    seen.add(node);
    secret ||= node.secret === true;
    if (typeof node.$id === 'string') {
      define(node.$id, node);
    }
    for (const [name, definition] of Object.entries(schemaMap(node.$defs))) {
      if (isRecord(definition)) {
        define(name, definition);
      }
    }
    pending.push(...childSchemas(node));
  }
  const tree = { definitions, secret };
  trees.set(schema, tree);
  return tree;
};

/** Whether a schema marks any value secret, at any depth. */
export const holdsSecrets = (schema: TSchema): boolean => {
  const { secret } = treeOf(schema);
  return secret;
};

/**
 * Adds to `leaves` the schemas a value of `schema` may match, through every reference and union member, and
 * answers false when one of them marks the value secret or names nothing this tree defines: a value that
 * cannot be shown to be clean is removed.
 */
const collectLeaves = (
  schema: unknown,
  tree: SchemaTree,
  leaves: SchemaNode[],
  seen: Set<unknown>
): boolean => {
  if (seen.has(schema) || !isRecord(schema)) {
    return true;
  }
  seen.add(schema);
  const node: SchemaNode = schema;
  if (node.secret === true) {
    return false;
  }
  const reference = typeof node.$ref === 'string' ? node.$ref.replace('#/$defs/', '') : undefined;
  const targets = reference === undefined ? [] : (tree.definitions.get(reference) ?? []);
  if (reference !== undefined && targets.length === 0) {
    return false;
  }
  const members = [
    ...targets,
    ...schemaList(node.anyOf),
    ...schemaList(node.oneOf),
    ...schemaList(node.allOf),
  ];
  if (!members.every((member) => collectLeaves(member, tree, leaves, seen))) {
    return false;
  }
  if (
    members.length === 0 ||
    node.type !== undefined ||
    node.properties !== undefined ||
    node.patternProperties !== undefined
  ) {
    leaves.push(node);
  }
  return true;
};

/** What each JSON type admits. */
const TYPE_CHECKS: ReadonlyMap<unknown, (value: unknown) => boolean> = new Map([
  ['string', (value: unknown) => typeof value === 'string'],
  ['boolean', (value: unknown) => typeof value === 'boolean'],
  ['number', (value: unknown) => typeof value === 'number'],
  ['integer', (value: unknown) => Number.isInteger(value)],
  ['null', (value: unknown) => value === null],
  ['array', (value: unknown) => Array.isArray(value)],
  ['object', isRecord],
]);

/** Whether a schema's `type` admits a value. A TypeBox type outside JSON, such as `Date`, admits anything. */
const typeAdmits = (type: unknown, value: unknown): boolean => {
  const matchesType = TYPE_CHECKS.get(type);
  if (!matchesType) {
    return true;
  }
  return matchesType(value);
};

/** Whether a schema holds no opinion on what is inside a value: nothing below it can be marked. */
const describesNothing = (leaf: SchemaNode): boolean =>
  leaf.properties === undefined &&
  leaf.patternProperties === undefined &&
  leaf.items === undefined &&
  (leaf.additionalProperties === undefined || leaf.additionalProperties === true);

/** The schemas of an array's element at `position`: a tuple's position, or a list's one schema of items. */
const itemSchemas = (leaf: SchemaNode, position: number): readonly unknown[] => {
  if (!Array.isArray(leaf.items)) {
    return leaf.items === undefined ? [UNDESCRIBED] : [leaf.items];
  }
  if (position < leaf.items.length) {
    return [leaf.items[position]];
  }
  if (!isRecord(leaf.additionalItems)) {
    return [];
  }
  return [leaf.additionalItems];
};

/** A copy of an array without what its schemas mark: a list loses the element, a tuple keeps its positions. */
const visitArray = (
  leaves: readonly SchemaNode[],
  elements: readonly unknown[],
  tree: SchemaTree
): unknown[] => {
  const tuple = leaves.some((leaf) => Array.isArray(leaf.items));
  const kept: unknown[] = [];
  for (const [position, element] of elements.entries()) {
    const schemas = leaves.flatMap((leaf) => itemSchemas(leaf, position));
    const visited = schemas.length ? visit(schemas, element, tree) : REMOVED;
    if (visited !== REMOVED) {
      kept.push(visited);
    } else if (tuple) {
      kept.push(null);
    }
  }
  return kept;
};

/**
 * The schemas one object schema gives a key: its property and the patterns the key matches, else its
 * additional properties. None when the schema refuses the key: a strict object.
 */
const fieldSchemas = (leaf: SchemaNode, key: string): readonly unknown[] => {
  const declared = [
    ...(Object.hasOwn(schemaMap(leaf.properties), key) ? [schemaMap(leaf.properties)[key]] : []),
    ...Object.entries(schemaMap(leaf.patternProperties))
      .filter(([pattern]) => compiled(pattern).test(key))
      .map(([, schema]) => schema),
  ];
  if (declared.length) {
    return declared;
  }
  if (leaf.additionalProperties === false) {
    return [];
  }
  if (!isRecord(leaf.additionalProperties)) {
    return [UNDESCRIBED];
  }
  return [leaf.additionalProperties];
};

/** A pattern of `patternProperties`, compiled once in unicode mode, as TypeBox compiles it to check a value. */
const compiled = (pattern: string): RegExp => {
  let expression = patterns.get(pattern);
  if (!expression) {
    expression = new RegExp(pattern, 'u');
    patterns.set(pattern, expression);
  }
  return expression;
};

/** A copy of an object without what its schemas mark, nor a key every schema refuses. */
const visitObject = (
  leaves: readonly SchemaNode[],
  fields: Readonly<Record<string, unknown>>,
  tree: SchemaTree
): Record<string, unknown> => {
  const kept: [string, unknown][] = [];
  for (const [key, field] of Object.entries(fields)) {
    const schemas = leaves.flatMap((leaf) => fieldSchemas(leaf, key));
    const visited = schemas.length ? visit(schemas, field, tree) : REMOVED;
    if (visited !== REMOVED) {
      kept.push([key, visited]);
    }
  }
  return Object.fromEntries(kept);
};

/**
 * A value as these schemas leave it: `REMOVED` when one marks it or none admits it, and otherwise a copy of
 * what they describe.
 */
const visit = (schemas: readonly unknown[], value: unknown, tree: SchemaTree): unknown => {
  const leaves: SchemaNode[] = [];
  const seen = new Set<unknown>();
  if (!schemas.every((schema) => collectLeaves(schema, tree, leaves, seen))) {
    return REMOVED;
  }
  const admitting = leaves.filter((leaf) => typeAdmits(leaf.type, value));
  if (admitting.length === 0) {
    return REMOVED;
  }
  if (admitting.every(describesNothing)) {
    return value;
  }
  if (Array.isArray(value)) {
    return visitArray(admitting, value, tree);
  }
  if (!isRecord(value)) {
    return value;
  }
  return visitObject(admitting, value, tree);
};

/**
 * A copy of a value without every field its schema marks with `secret: true`, at any depth: through objects,
 * records, arrays, tuples, unions, intersections, optional fields and references.
 */
export const withoutSecrets = (schema: TSchema, value: unknown): unknown => {
  const kept = visit([schema], value, treeOf(schema));
  return kept === REMOVED ? undefined : kept;
};

/** Keywords whose values are data, never schemas: `secret` inside one is the data's own. */
const DATA_KEYWORDS: ReadonlySet<string> = new Set(['const', 'default', 'enum', 'example', 'examples']);
/** Keywords whose values are named schemas: `secret` directly inside one is a field's name. */
const NAMED_SCHEMAS: ReadonlySet<string> = new Set(['properties', 'patternProperties', '$defs']);

/** A copy of a published schema or document without the `secret` keyword. */
export const withoutSecretKeyword = (node: unknown, named = false): unknown => {
  if (Array.isArray(node)) {
    return node.map((element) => withoutSecretKeyword(element));
  }
  if (!isRecord(node)) {
    return node;
  }
  const kept: [string, unknown][] = [];
  for (const [key, child] of Object.entries(node)) {
    if (named) {
      kept.push([key, withoutSecretKeyword(child)]);
    } else if (DATA_KEYWORDS.has(key) || key.startsWith('x-')) {
      kept.push([key, child]);
    } else if (!(key === 'secret' && child === true)) {
      kept.push([key, withoutSecretKeyword(child, NAMED_SCHEMAS.has(key))]);
    }
  }
  return Object.fromEntries(kept);
};
