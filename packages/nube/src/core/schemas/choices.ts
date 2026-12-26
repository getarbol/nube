/**
 * How a choice is published. TypeBox writes a value out of a few as a list of literals, or as an `enum` without its type, and a
 * choice of objects as `anyOf`. Generators, gateways and models read one `enum` with its type, and `oneOf` with the field that
 * tells the objects apart.
 */
import { isRecord } from '../internal/checks';
import type { JsonSchema } from './bundle';

/** The JSON type every value of a list has, when they share one. */
export const sharedType = (literals: readonly unknown[]): string | undefined => {
  const types = new Set(literals.map((literal) => (literal === null ? 'null' : typeof literal)));
  const [type] = types;
  return types.size === 1 && (type === 'string' || type === 'number' || type === 'boolean' || type === 'null')
    ? type
    : undefined;
};

/** The values a schema lists, when it is a list of them of one type and says nothing else. */
const listedValues = (schema: unknown): { type: string; literals: unknown[] } | undefined => {
  if (!isRecord(schema)) {
    return undefined;
  }
  const { type, const: literal, enum: listed, ...others } = schema;
  const literals = Array.isArray(listed) ? listed : [literal];
  const valueType = sharedType(literals);
  return valueType === undefined || Object.keys(others).length || (type !== undefined && type !== valueType)
    ? undefined
    : { type: valueType, literals };
};

/** A schema whose values out of a few are one `enum` with its type, among the other choices it may have. */
export const standardValues = (node: JsonSchema): JsonSchema => {
  if (Array.isArray(node.enum) && node.type === undefined) {
    const type = sharedType(node.enum);
    return type === undefined ? node : { type, ...node };
  }
  const choices = Array.isArray(node.anyOf) ? node.anyOf : [];
  const [first, ...others] = choices.flatMap((choice) => listedValues(choice) ?? []);
  const alike = others.filter(({ type }) => type === first?.type);
  if (!first || !alike.length) {
    return node;
  }
  const allowed = [...new Set([first, ...alike].flatMap(({ literals }) => literals))];
  const listed = { type: first.type, enum: allowed };
  const { anyOf: _choices, ...own } = node;
  const rest = choices.filter((choice) => listedValues(choice)?.type !== first.type);
  return rest.length ? { ...own, anyOf: [listed, ...rest] } : { ...own, ...listed };
};

/** Where an OpenAPI document keeps its schemas. */
const COMPONENTS = '#/components/schemas/';

/** The one text a field takes, when it takes only one. */
const onlyText = (field: unknown): string | undefined => {
  const { const: literal, enum: listed } = isRecord(field) ? field : {};
  const [text, ...others] = Array.isArray(listed) ? listed : [literal];
  return typeof text === 'string' && !others.length ? text : undefined;
};

/** The text a component gives one of its fields, when it always has that field and that text. */
const fixedText = (component: unknown, name: string): string | undefined => {
  const { properties, required } = isRecord(component) ? component : {};
  return isRecord(properties) && Array.isArray(required) && required.includes(name)
    ? onlyText(properties[name])
    : undefined;
};

/** Which component each text of one field stands for, when every choice is a component that gives it another text. */
const mappingOf = (
  name: string,
  references: readonly string[],
  components: Readonly<Record<string, unknown>>
): Record<string, string> | undefined => {
  const named = references.flatMap((reference): [string, string][] => {
    const text = fixedText(components[reference.replace(COMPONENTS, '')], name);
    return text === undefined ? [] : [[text, reference]];
  });
  const mapping = Object.fromEntries(named);
  return Object.keys(mapping).length === references.length ? mapping : undefined;
};

/** The field that tells the choices of a union apart, and which component each of its texts stands for. */
const discriminatorOf = (choices: readonly unknown[], components: Readonly<Record<string, unknown>>) => {
  const references = choices.map((choice) => (isRecord(choice) ? String(choice.$ref) : ''));
  const [first = ''] = references;
  const component = components[first.replace(COMPONENTS, '')];
  const names =
    isRecord(component) && isRecord(component.properties) ? Object.keys(component.properties) : [];
  for (const propertyName of names) {
    const mapping = mappingOf(propertyName, references, components);
    if (mapping) {
      return { propertyName, mapping };
    }
  }
  return undefined;
};

/**
 * A copy of a document in which every choice of named objects that one field tells apart, such as `type`, is `oneOf` with the
 * `discriminator` that says which: a generated client then has one type for each, and reads the right one.
 */
export const discriminated = (value: unknown, components: Readonly<Record<string, unknown>>): unknown => {
  if (Array.isArray(value)) {
    return value.map((element) => discriminated(element, components));
  }
  if (!isRecord(value)) {
    return value;
  }
  const { anyOf: choices, ...own } = value;
  const discriminator =
    Array.isArray(choices) && choices.length > 1 ? discriminatorOf(choices, components) : undefined;
  return Object.fromEntries(
    Object.entries(discriminator ? { ...own, oneOf: choices, discriminator } : value).map(([name, held]) => [
      name,
      discriminated(held, components),
    ])
  );
};
