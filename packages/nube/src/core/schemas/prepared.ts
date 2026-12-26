/**
 * A schema in the form TypeBox checks fastest. TypeBox reads a schema again for every value: the names of a closed object
 * become a regular expression each time, each `$id` a URL, and each `$ref` a search of the whole schema. A list of fifty
 * patients pays them thousands of times.
 */
import type { TSchema } from 'typebox';

import { isRecord } from '../internal/checks';
import { ANNOTATIONS, holdsData, schemasIn } from './bundle';
import type { JsonSchema } from './bundle';

/** The keywords whose answer depends on where a schema stands. One that has any is checked as it was written. */
const DEPENDS_ON_PLACE = [
  '$anchor',
  '$dynamicAnchor',
  '$dynamicRef',
  '$recursiveAnchor',
  '$recursiveRef',
  'unevaluatedItems',
  'unevaluatedProperties',
] as const;

/** What a schema and those below it say of themselves. */
interface Survey {
  /** The schema each `$ref` names. */
  readonly named: ReadonlyMap<string, JsonSchema>;
  /** Whether a copy of it admits what it does. */
  readonly isPortable: boolean;
  /** Whether any of them declares a default. */
  readonly hasDefault: boolean;
}

/** Whether two schemas have the same rules, as two uses of one schema do that describe it in their own words. */
const sameRules = (one: JsonSchema, other: JsonSchema): boolean =>
  one['~refine'] === other['~refine'] &&
  [...new Set([...Object.keys(one), ...Object.keys(other)])].every(
    (keyword) => ANNOTATIONS.has(keyword) || one[keyword] === other[keyword]
  );

/** Every object a schema is made of, once: the schemas, and the maps and lists that hold them. */
const nodesOf = (schema: object): ReadonlySet<JsonSchema> => {
  const nodes = new Set([schema as JsonSchema]);
  // A set also visits what is added to it on the way.
  for (const node of nodes) {
    for (const [keyword, held] of Object.entries(node)) {
      if (typeof held === 'object' && held !== null && !holdsData(keyword)) {
        nodes.add(held as JsonSchema);
      }
    }
  }
  return nodes;
};

const takeSurvey = (schema: object): Survey => {
  const nodes = [...nodesOf(schema)];
  const references = new Set(nodes.flatMap(({ $ref }) => (typeof $ref === 'string' ? [$ref] : [])));
  const named = new Map<string, JsonSchema>();
  const ambiguous = nodes.some((node) => {
    if (typeof node.$id !== 'string' || !references.has(node.$id)) {
      return false;
    }
    const namesake = named.get(node.$id);
    named.set(node.$id, namesake ?? node);
    return namesake !== undefined && !sameRules(namesake, node);
  });
  return {
    named,
    // A pointer, a URL or the name of no schema here is left for TypeBox to resolve.
    isPortable:
      !ambiguous &&
      named.size === references.size &&
      !nodes.some((node) => DEPENDS_ON_PLACE.some((keyword) => keyword in node)),
    hasDefault: nodes.some((node) => 'default' in node),
  };
};

const surveys = new WeakMap<object, Survey>();
const surveyOf = (schema: object): Survey => {
  const survey = surveys.get(schema) ?? takeSurvey(schema);
  surveys.set(schema, survey);
  return survey;
};

/** The rule of a closed object, by a set of its names. */
const onlyKeys = (properties: JsonSchema) => {
  const known = new Set(Object.keys(properties));
  return {
    check: (record: object) => Object.getOwnPropertyNames(record).every((key) => known.has(key)),
    // Never read: the schema as it was written says what a refused value breaks.
    error: () => 'must not have other fields',
  };
};

/** Copies a schema with every reference replaced by the copy of what it names, and its patterns and closed objects read once. */
const copyOf = (
  schema: unknown,
  named: ReadonlyMap<string, JsonSchema>,
  copies: WeakMap<object, unknown>
): unknown => {
  if (!isRecord(schema)) {
    return schema;
  }
  const known = copies.get(schema);
  if (known) {
    return known;
  }
  const copy: JsonSchema = {};
  // Known before it is complete, as what it holds may refer to it.
  copies.set(schema, copy);
  // By name, as TypeBox keeps a refinement where a spread does not see it.
  const keywords = Object.getOwnPropertyNames(schema).map((keyword) => [keyword, schema[keyword]] as const);
  const { $id: _id, $defs: _definitions, $ref: reference, ...rules } = Object.fromEntries(keywords);
  Object.assign(
    copy,
    rules,
    schemasIn(rules, (below) => copyOf(below, named, copies))
  );
  if (typeof reference === 'string') {
    const choices = (copy.allOf as unknown[] | undefined) ?? [];
    copy.allOf = [...choices, copyOf(named.get(reference), named, copies)];
  }
  if (typeof copy.pattern === 'string') {
    copy.pattern = new RegExp(copy.pattern, 'u');
  }
  const { type, properties, patternProperties, additionalProperties } = copy;
  if (type === 'object' && isRecord(properties) && !patternProperties && additionalProperties === false) {
    delete copy.additionalProperties;
    // First, as a refinement of the project reads a value whose fields were checked.
    copy['~refine'] = [onlyKeys(properties), ...((copy['~refine'] as unknown[] | undefined) ?? [])];
  }
  return copy;
};

/** The copies of the schemas below which nothing is a reference: every schema that holds them shares them. */
const withoutReferences = new WeakMap<object, unknown>();
/** Each schema that was checked, as it is checked. */
const prepared = new WeakMap<object, TSchema>();

/** A schema as it is checked: it admits the same values, and is made the first time one is. */
export const preparedSchema = (schema: TSchema): TSchema => {
  const known = prepared.get(schema);
  if (known) {
    return known;
  }
  const { named, isPortable } = surveyOf(schema);
  const copies = named.size ? new WeakMap<object, unknown>() : withoutReferences;
  const ready = isPortable ? (copyOf(schema, named, copies) as TSchema) : schema;
  prepared.set(schema, ready);
  return ready;
};

/** Whether a schema or one below it declares a default. */
export const declaresDefault = (schema: TSchema): boolean => surveyOf(schema).hasDefault;
