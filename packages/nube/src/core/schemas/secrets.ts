import type { TSchema } from 'typebox';

import { isRecord, readList } from '../internal/checks';
/**
 * Secret fields: `secret: true` on a schema marks a value that capture never sends. `withoutSecrets` removes
 * what a schema marks from a value of that schema, at any depth.
 */
import { readFields, schemaPattern } from './json-schema';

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

/** The choices of a schema, and the parts that it joins. */
const listParts = (node: SchemaNode): readonly unknown[] =>
  [node.anyOf, node.oneOf, node.allOf].flatMap(readList);

/** The schemas of a rule that depends on the rest of the value, which `visit` does not follow. */
const dependentParts = (node: SchemaNode): readonly unknown[] => [
  node.if,
  node.then,
  node.else,
  node.not,
  node.contains,
  node.propertyNames,
  node.unevaluatedItems,
  node.unevaluatedProperties,
  ...Object.values(readFields(node, 'dependentSchemas')),
];

/** The schemas directly below a schema, whichever keyword holds them. */
const childSchemas = (node: SchemaNode): readonly unknown[] => [
  ...['properties', 'patternProperties', '$defs'].flatMap((name) => Object.values(readFields(node, name))),
  node.additionalProperties,
  node.additionalItems,
  ...[node.items].flat(),
  ...readList(node.prefixItems),
  ...listParts(node),
  ...dependentParts(node),
];

/** A schema's tree: what `$ref` may name in it, and whether it marks anything secret. */
const getTree = (schema: object): SchemaTree => {
  const known = trees.get(schema);
  if (known) {
    return known;
  }
  const definitions = new Map<string, readonly SchemaNode[]>();
  /** Adds one more definition of a name; two of one name both apply. */
  const define = (name: unknown, node: unknown) => {
    if (typeof name === 'string' && isRecord(node)) {
      definitions.set(name, [...(definitions.get(name) ?? []), node]);
    }
  };
  const nodes = new Set<unknown>([schema]);
  // A set also visits what is added to it on the way.
  for (const node of nodes) {
    for (const child of isRecord(node) ? childSchemas(node) : []) {
      nodes.add(child);
    }
  }
  const schemas = [...nodes].filter(isRecord);
  for (const node of schemas) {
    define(node.$id, node);
    for (const [name, definition] of Object.entries(readFields(node, '$defs'))) {
      define(name, definition);
    }
  }
  const tree = { definitions, secret: schemas.some((node) => node.secret === true) };
  trees.set(schema, tree);
  return tree;
};

/** Whether a schema marks any value secret, at any depth. */
export const holdsSecrets = (schema: TSchema): boolean => getTree(schema).secret;

/** The schemas that a `$ref` names, none without one, and undefined when it names none of the tree. */
const findTargets = ({ $ref: reference }: SchemaNode, tree: SchemaTree): readonly SchemaNode[] | undefined =>
  typeof reference === 'string' ? tree.definitions.get(reference.replace('#/$defs/', '')) : [];

/** Whether one of these schemas, or any below them, marks a value secret or names a schema that is not there. */
const marksSecret = (schemas: readonly unknown[], tree: SchemaTree): boolean => {
  const nodes = new Set(schemas);
  for (const node of nodes) {
    if (!isRecord(node)) {
      continue;
    }
    const targets = findTargets(node, tree);
    if (node.secret === true || !targets) {
      return true;
    }
    for (const below of [...targets, ...childSchemas(node)]) {
      nodes.add(below);
    }
  }
  return false;
};

/**
 * Adds to `leaves` the schemas a value may match. False when one is secret or unknown, or when a rule that
 * depends on the rest of the value marks something: that value is removed.
 */
const collectLeaves = (
  schema: unknown,
  tree: SchemaTree,
  leaves: SchemaNode[],
  seen: Set<unknown>,
): boolean => {
  if (seen.has(schema) || !isRecord(schema)) {
    return true;
  }
  seen.add(schema);
  const targets = findTargets(schema, tree);
  if (schema.secret === true || !targets || marksSecret(dependentParts(schema), tree)) {
    return false;
  }
  const members = [...targets, ...listParts(schema)];
  if (!members.every((member) => collectLeaves(member, tree, leaves, seen))) {
    return false;
  }
  if (
    members.length === 0 ||
    schema.type !== undefined ||
    schema.properties !== undefined ||
    schema.patternProperties !== undefined
  ) {
    leaves.push(schema);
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
const typeAdmits = (type: unknown, value: unknown): boolean => TYPE_CHECKS.get(type)?.(value) ?? true;

/** Whether a schema holds no opinion on what is inside a value: nothing below it can be marked. */
const describesNothing = (leaf: SchemaNode): boolean =>
  leaf.properties === undefined &&
  leaf.patternProperties === undefined &&
  leaf.items === undefined &&
  leaf.prefixItems === undefined &&
  (leaf.additionalProperties === undefined || leaf.additionalProperties === true);

/** The schemas of a tuple's positions: `prefixItems`, or the list in `items` that TypeBox writes. */
const listPositions = ({ prefixItems, items }: SchemaNode): readonly unknown[] | undefined =>
  [prefixItems, items].find(Array.isArray);

/** The schemas of an array's element at `position`: a tuple's position, or a list's one schema of items. */
const itemSchemas = (leaf: SchemaNode, position: number): readonly unknown[] => {
  const positions = listPositions(leaf) ?? [];
  if (position < positions.length) {
    return [positions[position]];
  }
  if (Array.isArray(leaf.items)) {
    return [leaf.additionalItems].filter(isRecord);
  }
  return leaf.items === false ? [] : [leaf.items ?? UNDESCRIBED];
};

/** A copy of an array without what its schemas mark: a list loses the element, a tuple keeps its positions. */
const visitArray = (
  leaves: readonly SchemaNode[],
  elements: readonly unknown[],
  tree: SchemaTree,
): unknown[] => {
  const isTuple = leaves.some(listPositions);
  return elements
    .map((element, position) => {
      const schemas = leaves.flatMap((leaf) => itemSchemas(leaf, position));
      const visited = schemas.length > 0 ? visit(schemas, element, tree) : REMOVED;
      return visited === REMOVED && isTuple ? null : visited;
    })
    .filter((visited) => visited !== REMOVED);
};

/**
 * The schemas one object schema gives a key: its property and the patterns the key matches, else its
 * additional properties. None when the schema refuses the key: a strict object.
 */
const fieldSchemas = (leaf: SchemaNode, key: string): readonly unknown[] => {
  const properties = readFields(leaf, 'properties');
  const declared = [
    ...(Object.hasOwn(properties, key) ? [properties[key]] : []),
    ...Object.entries(readFields(leaf, 'patternProperties'))
      .filter(([pattern]) => compiled(pattern).test(key))
      .map(([, schema]) => schema),
  ];
  if (declared.length > 0) {
    return declared;
  }
  if (leaf.additionalProperties === false) {
    return [];
  }
  return [isRecord(leaf.additionalProperties) ? leaf.additionalProperties : UNDESCRIBED];
};

/** A pattern of `patternProperties`, compiled once in unicode mode, as TypeBox compiles it to check a value. */
const compiled = (pattern: string): RegExp => {
  const expression = patterns.get(pattern) ?? schemaPattern(pattern);
  patterns.set(pattern, expression);
  return expression;
};

/** A copy of an object without what its schemas mark, nor a key every schema refuses. */
const visitObject = (
  leaves: readonly SchemaNode[],
  fields: Readonly<Record<string, unknown>>,
  tree: SchemaTree,
): Record<string, unknown> => {
  const visited = Object.entries(fields).map(([key, field]) => {
    const schemas = leaves.flatMap((leaf) => fieldSchemas(leaf, key));
    return [key, schemas.length > 0 ? visit(schemas, field, tree) : REMOVED] as const;
  });
  return Object.fromEntries(visited.filter(([, field]) => field !== REMOVED));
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
  return isRecord(value) ? visitObject(admitting, value, tree) : value;
};

/**
 * A copy of a value without every field its schema marks with `secret: true`, at any depth: through objects,
 * records, arrays, tuples, unions, intersections, optional fields and references.
 */
export const withoutSecrets = (
  /** Whose fields with `secret: true` are left out. */
  schema: TSchema,
  /** What the schema describes. It is copied, never changed. */
  value: unknown,
): unknown => {
  const kept = visit([schema], value, getTree(schema));
  return kept === REMOVED ? undefined : kept;
};
