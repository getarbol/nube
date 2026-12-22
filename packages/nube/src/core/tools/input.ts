/**
 * An operation's input as an MCP tool lists it, and the rules that keep that listing one every host reads. A
 * host hands each tool's `inputSchema` to its model provider with every request.
 */
import type { TSchema } from 'typebox';

import { isRecord } from '../internal/checks';
import {
  canonical,
  JSON_TYPES,
  localDefinition,
  patternError,
  refersOutside,
  standaloneSchema,
  walkSchema,
} from '../schemas/bundle';
import type { JsonSchema } from '../schemas/bundle';
import { wireInput } from '../schemas/input';

/** A tool's `inputSchema`: an object at the root, as MCP requires. */
export type ToolInputSchema = JsonSchema & { type: 'object' };

/** One thing in a listed tool input that a host refuses. */
export interface ToolInputFault {
  /** The field, as the operation's input names it: `input.filters[]`. */
  path: string;
  /** What is there, as a phrase that follows the path, and who refuses it. */
  problem: string;
  /** What to write instead. */
  fix: string;
}

/** The names the Anthropic API takes for a field of a tool input. */
const FIELD_NAME = /^[a-zA-Z0-9_.-]{1,64}$/;
/** The keywords that hold schemas by name, which a listing rewrites one by one. */
const SCHEMA_MAPS = ['properties', 'patternProperties', '$defs'] as const;
/** The keywords that hold one schema or a list of them. */
const SCHEMA_SLOTS = ['anyOf', 'oneOf', 'allOf', 'items', 'additionalProperties', 'not'] as const;
/** The keywords that say what a value is; a schema with none of them admits anything. */
const SHAPES = ['type', 'enum', 'const', '$ref', 'anyOf', 'oneOf', 'allOf', 'not'] as const;
/** What to write in place of a type JSON has no value for. */
const TYPE_FIXES: Readonly<Record<string, string>> = {
  bigint: 't.String({ pattern: "^-?[0-9]+$" }) and convert it in the handler, or t.Integer()',
  undefined: 't.Optional(…) on the field, which leaves it out',
  void: 't.Optional(…) on the field, which leaves it out',
};

/** Each operation input's listing, built once: an application's operations never change. */
const listings = new WeakMap<TSchema, ToolInputSchema>();

/** The JSON type every value of a list has, when they share one. */
const sharedType = (literals: readonly unknown[]): string | undefined => {
  const types = new Set(literals.map((literal) => (literal === null ? 'null' : typeof literal)));
  const [type] = types;
  return types.size === 1 && (type === 'string' || type === 'number' || type === 'boolean' || type === 'null')
    ? type
    : undefined;
};

/** Whether a schema is a list of literals of one stated type and nothing else. */
const bareEnum = (schema: unknown): schema is JsonSchema & { type: string; enum: unknown[] } =>
  isRecord(schema) &&
  typeof schema.type === 'string' &&
  Array.isArray(schema.enum) &&
  Object.keys(schema).every((key) => key === 'enum' || key === 'type');

/** A node as hosts read it best, admitting the same values. */
const listedNode = (node: JsonSchema): JsonSchema => {
  const { const: literal, ...unlabelled } = node;
  const literalType = 'const' in node && node.enum === undefined ? sharedType([literal]) : undefined;
  const stated: JsonSchema = literalType === undefined ? node : { ...unlabelled, enum: [literal] };
  const valuesType =
    Array.isArray(stated.enum) && stated.enum.length && stated.type === undefined
      ? sharedType(stated.enum)
      : undefined;
  const typed: JsonSchema = valuesType === undefined ? stated : { type: valuesType, ...stated };
  const { anyOf, ...rest } = typed;
  const [first] = Array.isArray(anyOf) ? anyOf : [];
  if (
    Array.isArray(anyOf) &&
    anyOf.length > 1 &&
    anyOf.every(bareEnum) &&
    bareEnum(first) &&
    anyOf.every((member) => member.type === first.type) &&
    rest.enum === undefined &&
    (rest.type === undefined || rest.type === first.type)
  ) {
    const allowed = [...new Set(anyOf.flatMap((member) => member.enum))];
    return { ...rest, type: first.type, enum: allowed };
  }
  return typed.type === 'object' && typed.properties === undefined ? { ...typed, properties: {} } : typed;
};

/** A copy of a schema with every schema below it, and then itself, as hosts read it best. */
const listed = (schema: unknown): unknown => {
  if (!isRecord(schema)) {
    return schema;
  }
  const copy: JsonSchema = { ...schema };
  for (const key of SCHEMA_MAPS) {
    const children = schema[key];
    if (isRecord(children)) {
      copy[key] = Object.fromEntries(Object.entries(children).map(([name, child]) => [name, listed(child)]));
    }
  }
  for (const key of SCHEMA_SLOTS) {
    const children = schema[key];
    if (Array.isArray(children)) {
      copy[key] = children.map(listed);
    } else if (isRecord(children)) {
      copy[key] = listed(children);
    }
  }
  return listedNode(copy);
};

/** One field of a listed union: the one schema every member that declares it gives it, or each as a choice. */
const fieldChoices = (schemas: readonly JsonSchema[]): JsonSchema => {
  const distinct = [...new Map(schemas.map((schema) => [canonical(schema), schema])).values()];
  const [first] = distinct;
  return distinct.length === 1 && first ? first : { anyOf: distinct };
};

/** The fields a union member declares. */
const fields = (member: JsonSchema): Record<string, JsonSchema> =>
  (member.properties ?? {}) as Record<string, JsonSchema>;

/**
 * A union of objects as one object: every member's fields and key patterns, a field required when every
 * member requires it, and a field the members declare differently as their choices.
 */
const mergedMembers = (root: JsonSchema, members: readonly JsonSchema[]): JsonSchema => {
  const names = [...new Set(members.flatMap((member) => Object.keys(fields(member))))];
  // A record member admits keys by pattern: its patterns join the listing, as its fields would.
  const patterns = new Map<string, JsonSchema[]>();
  for (const member of members) {
    for (const [pattern, keys] of Object.entries(
      (member.patternProperties ?? {}) as Record<string, JsonSchema>
    )) {
      const declared = patterns.get(pattern) ?? [];
      declared.push(keys);
      patterns.set(pattern, declared);
    }
  }
  const required = names.filter((name) =>
    members.every((member) => Array.isArray(member.required) && member.required.includes(name))
  );
  const merged: JsonSchema = {
    type: 'object',
    ...root,
    properties: Object.fromEntries(
      names.map((name) => [
        name,
        fieldChoices(
          members.flatMap((member) => (name in fields(member) ? [fields(member)[name] ?? {}] : []))
        ),
      ])
    ),
    ...(patterns.size
      ? {
          patternProperties: Object.fromEntries(
            [...patterns].map(([pattern, schemas]) => [pattern, fieldChoices(schemas)])
          ),
        }
      : {}),
    ...(required.length ? { required } : {}),
    ...(members.every((member) => member.additionalProperties === false)
      ? { additionalProperties: false }
      : {}),
  };
  return merged;
};

/**
 * An operation's input as a tool's `inputSchema`: self-contained, with an object at the root, as MCP requires
 * and hosts enforce.
 */
export const toolInputSchema = (input: TSchema): ToolInputSchema => {
  const known = listings.get(input);
  if (known) {
    return known;
  }
  const standalone = standaloneSchema(wireInput(input)) as JsonSchema;
  const named = localDefinition(standalone, standalone);
  // A recursive input is a reference at its root: the definition it names lists there, annotations over it.
  const schema: JsonSchema =
    named === standalone
      ? standalone
      : {
          ...named,
          ...Object.fromEntries(Object.entries(standalone).filter(([key]) => key !== '$ref')),
        };
  const { anyOf, ...root } = schema;
  const members = Array.isArray(anyOf)
    ? anyOf.map((member: JsonSchema) => localDefinition(member, standalone))
    : [];
  const merged =
    members.length && members.every((member) => member.type === 'object')
      ? mergedMembers(root, members)
      : schema;
  const listing = { ...(listed(merged) as JsonSchema), type: 'object' } as ToolInputSchema;
  listings.set(input, listing);
  return listing;
};

/** How a fault names a type no JSON value has, and what to write for it. */
const foreignType = (path: string, types: readonly unknown[]): ToolInputFault => {
  const [first] = types;
  const typeList = types.map((type) => JSON.stringify(type)).join(', ');
  const fix =
    TYPE_FIXES[String(first)] ?? 'a string, number, integer, boolean, array or object the handler converts';
  return {
    path,
    problem: `the type ${typeList}, which JSON has no value for: MCP requires a valid JSON Schema and the Anthropic API checks it`,
    fix,
  };
};

/** A field that says nothing about its value. */
const untyped = (path: string): ToolInputFault => ({
  path,
  problem:
    'no type (t.Any or t.Unknown), so a model cannot tell what to send: Gemini requires a type and OpenAI has refused a field without one',
  fix: 'the shape it takes, such as t.Object({ … }) or t.Record(t.String(), t.String()), or t.String() holding JSON when the shape is open',
});

/** Everything in a listed tool input that a host refuses, in the order the schema declares it. */
export const toolInputFaults = (listing: JsonSchema): ToolInputFault[] => {
  const faults: ToolInputFault[] = [];
  for (const keyword of ['anyOf', 'oneOf', 'allOf']) {
    if (keyword in listing) {
      faults.push({
        path: 'input',
        problem: `${keyword} at its root, which the Anthropic API refuses in a tool input`,
        fix: 'one strict object, or a union of strict objects, which lists as one object',
      });
    }
  }
  walkSchema(listing, 'input', (node, path) => {
    if (node === true) {
      faults.push(untyped(path));
    }
    if (!isRecord(node)) {
      return;
    }
    const types = [node.type].flat().filter((type) => type !== undefined);
    const foreign = types.filter((type) => !JSON_TYPES.has(type));
    if (foreign.length) {
      faults.push(foreignType(path, foreign));
    } else if (!SHAPES.some((keyword) => keyword in node)) {
      faults.push(untyped(path));
    }
    if (refersOutside(node, listing)) {
      faults.push({
        path,
        problem: `a reference to ${JSON.stringify(node.$ref)}, a schema outside the listing, which MCP forbids a host to fetch`,
        fix: 'the schema itself, or a t.Cyclic definition, which lists under $defs',
      });
    }
    if (types.includes('array') && (Array.isArray(node.items) || node.prefixItems !== undefined)) {
      faults.push({
        path,
        problem:
          'a tuple, a list with a schema for each position, in a form JSON Schema 2020-12 dropped: the Anthropic and OpenAI APIs refuse it',
        fix: 'an object with a named field for each position, or t.Array(item, { minItems, maxItems })',
      });
    } else if (types.includes('array') && node.items === undefined) {
      faults.push({
        path,
        problem: 'an array that does not say what its items are: OpenAI and Gemini refuse it',
        fix: 't.Array(item) with the schema of one item',
      });
    }
    const invalid = patternError(node.pattern);
    if (invalid !== undefined) {
      faults.push({
        path,
        problem: `a pattern that is no regular expression (${invalid}): the Anthropic API refuses it`,
        fix: 'a pattern new RegExp(pattern, "u") accepts',
      });
    }
    const misnamed = Object.keys(isRecord(node.properties) ? node.properties : {}).filter(
      (name) => !FIELD_NAME.test(name)
    );
    for (const name of misnamed) {
      faults.push({
        path: `${path}.${name}`,
        problem:
          'a name the Anthropic API refuses: a field takes 1 to 64 letters, digits, underscores, dots and hyphens',
        fix: "a name such as given_name, and the original in the field's description",
      });
    }
  });
  return faults;
};

/**
 * Refuses a tool whose listed input a host would refuse, naming every such field and what to write instead.
 */
export const checkToolInput = (operation: string, tool: string, input: TSchema): void => {
  const faults = toolInputFaults(toolInputSchema(input));
  if (!faults.length) {
    return;
  }
  // Fields with one fault share a line: ten untyped fields read as one thing to fix, not ten.
  const lines = new Map<string, string[]>();
  for (const { path, problem, fix } of faults) {
    const line = `${problem}. Write ${fix}.`;
    lines.set(line, [...(lines.get(line) ?? []), path]);
  }
  throw new TypeError(
    [
      `Operation "${operation}": hosts refuse the input of its MCP tool "${tool}", and some then fail every tool of the server.`,
      ...[...lines].map(([line, paths]) => `  ${paths.join(', ')}: ${line}`),
      'Or keep the route on HTTP (omit mcp) and give agents their own tool in mcp/tools/ that calls the same function: vp exec nube gen tool <name>.',
      'The MCP guide lists what a tool input may hold under "Write an input every host reads".',
    ].join('\n')
  );
};
