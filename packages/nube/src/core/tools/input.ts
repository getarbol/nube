/**
 * An operation's input as an MCP tool lists it, and the rules that keep that listing one every host reads. A
 * host hands each tool's `inputSchema` to its model provider with every request.
 */
import type { TSchema } from 'typebox';

import { isRecord } from '../internal/checks';
import {
  canonical,
  changeSchemas,
  localDefinition,
  refersOutside,
  schemaPlaces,
  standaloneSchema,
} from '../schemas/bundle';
import type { JsonSchema } from '../schemas/bundle';
import { sharedType, standardValues } from '../schemas/choices';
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
const FIELD_NAME = /^[a-zA-Z0-9_.\-]{1,64}$/v;
/** The keywords that say what a value is; a schema with none of them admits anything. */
const SHAPES = ['type', 'enum', 'const', '$ref', 'anyOf', 'oneOf', 'allOf', 'not'] as const;

/** Each operation input's listing, built once: an application's operations never change. */
const listings = new WeakMap<TSchema, ToolInputSchema>();

/**
 * A node as hosts read it best, admitting the same values: one literal is a list of one, and an object names
 * its fields.
 */
const listedNode = (node: JsonSchema): JsonSchema => {
  const { const: literal, ...own } = node;
  if ('const' in node && node.enum === undefined && sharedType([literal]) !== undefined) {
    return { ...own, enum: [literal] };
  }
  return node.type === 'object' && node.properties === undefined ? { ...node, properties: {} } : node;
};

/** A copy of a schema with every schema below it, and then itself, as hosts read it best. */
const listed = (schema: unknown): unknown =>
  isRecord(schema) ? listedNode(standardValues({ ...schema, ...changeSchemas(schema, listed) })) : schema;

/** One field of a listed union: the one schema every member that declares it gives it, or each as a choice. */
const fieldChoices = (schemas: readonly JsonSchema[]): JsonSchema => {
  const distinct = [...new Map(schemas.map((schema) => [canonical(schema), schema])).values()];
  const [first] = distinct;
  return distinct.length === 1 && first ? first : { anyOf: distinct };
};

/** The fields an object schema declares. */
export const declaredFields = (node: JsonSchema) =>
  (isRecord(node.properties) ? node.properties : {}) as Record<string, JsonSchema>;

/**
 * A union of objects as one object, for a tool: every member's fields, required when every member requires
 * them. A field the members declare differently is a choice.
 */
const mergedMembers = (root: JsonSchema, members: readonly JsonSchema[]): JsonSchema => {
  const names = [...new Set(members.flatMap((member) => Object.keys(declaredFields(member))))];
  const required = names.filter((name) =>
    members.every((member) => Array.isArray(member.required) && member.required.includes(name)),
  );
  const others = members.flatMap(({ patternProperties, additionalProperties }) =>
    [...Object.values(isRecord(patternProperties) ? patternProperties : {}), additionalProperties].filter(
      isRecord,
    ),
  );
  const isClosed = members.every((member) => member.additionalProperties === false);
  return {
    type: 'object',
    ...root,
    properties: Object.fromEntries(
      names.map((name) => [
        name,
        fieldChoices(
          // A field may have the name of one that every object inherits, such as `constructor`.
          members
            .map(declaredFields)
            .flatMap((fields) => (Object.hasOwn(fields, name) ? [fields[name] ?? {}] : [])),
        ),
      ]),
    ),
    ...(required.length > 0 ? { required } : {}),
    ...(isClosed ? { additionalProperties: false } : {}),
    ...(others.length > 0 ? { additionalProperties: fieldChoices(others) } : {}),
  };
};

/**
 * An operation's input as a tool's `inputSchema`: self-contained, with an object at the root, as MCP requires
 * and hosts enforce.
 */
export const toolInputSchema = (input: TSchema): ToolInputSchema =>
  listings.getOrInsertComputed(input, () => {
    const standalone = standaloneSchema(wireInput(input)) as JsonSchema;
    const { $ref: _reference, ...annotations } = standalone;
    const named = localDefinition(standalone, standalone);
    // A recursive input is a reference at its root: the definition it names lists there, annotations over it.
    const schema: JsonSchema = named === standalone ? standalone : { ...named, ...annotations };
    const { anyOf, ...root } = schema;
    const members = Array.isArray(anyOf)
      ? anyOf.map((member: JsonSchema) => localDefinition(member, standalone))
      : [];
    const isUnion = members.length > 0 && members.every((member) => member.type === 'object');
    return { ...(listed(isUnion ? mergedMembers(root, members) : schema) as JsonSchema), type: 'object' };
  });

/** A field that says nothing about its value. */
const untyped = (path: string): ToolInputFault => ({
  path,
  problem:
    'no type (t.Any or t.Unknown), so a model cannot tell what to send: Gemini requires a type and OpenAI has refused a field without one',
  fix: 'the shape it takes, such as t.Object({ … }) or t.Record(t.String(), t.String()), or t.String() holding JSON when the shape is open',
});

/** What a host refuses of a list: one that says no items, or a schema for each position. */
const listFault = (node: JsonSchema): Omit<ToolInputFault, 'path'> | undefined => {
  if (![node.type].flat().includes('array')) {
    return undefined;
  }
  if (Array.isArray(node.items) || node.prefixItems !== undefined) {
    return {
      problem: 'a tuple, a list with a schema for each position: the Anthropic and OpenAI APIs refuse it',
      fix: 'an object with a named field for each position, or t.Array(item, { minItems, maxItems })',
    };
  }
  return node.items === undefined
    ? {
        problem: 'an array that does not say what its items are: OpenAI and Gemini refuse it',
        fix: 't.Array(item) with the schema of one item',
      }
    : undefined;
};
/** The fault of a schema that is somewhere else, which whoever reads the listing may not go for. */
export const listOutsideReference = (
  node: JsonSchema,
  path: string,
  listing: JsonSchema,
  reader: 'host' | 'client',
): ToolInputFault[] =>
  refersOutside(node, listing)
    ? [
        {
          path,
          problem: `a reference to ${JSON.stringify(node.$ref)}, a schema outside the listing, which MCP forbids a ${reader} to fetch`,
          fix: 'the schema itself, or a t.Cyclic definition, which lists under $defs',
        },
      ]
    : [];

/** What a host refuses of one schema of a listed tool input. */
const listSchemaFaults = (node: JsonSchema, path: string, listing: JsonSchema): ToolInputFault[] => {
  const list = listFault(node);
  const misnamed = Object.keys(declaredFields(node)).filter((name) => !FIELD_NAME.test(name));
  return [
    ...(SHAPES.some((keyword) => keyword in node) ? [] : [untyped(path)]),
    ...listOutsideReference(node, path, listing, 'host'),
    ...(list ? [{ path, ...list }] : []),
    ...misnamed.map((name) => ({
      path: `${path}.${name}`,
      problem:
        'a name the Anthropic API refuses: a field takes 1 to 64 letters, digits, underscores, dots and hyphens',
      fix: "a name such as given_name, and the original in the field's description",
    })),
  ];
};

/** Everything in a listed tool input that a host refuses, in the order the schema declares it. */
export const toolInputFaults = (listing: JsonSchema): ToolInputFault[] => [
  ...['anyOf', 'oneOf', 'allOf']
    .filter((keyword) => keyword in listing)
    .map((keyword) => ({
      path: 'input',
      problem: `${keyword} at its root, which the Anthropic API refuses in a tool input`,
      fix: 'one strict object, or a union of strict objects, which lists as one object',
    })),
  ...schemaPlaces(listing, 'input').flatMap(({ node, path }) => {
    if (node === true) {
      return [untyped(path)];
    }
    return isRecord(node) ? listSchemaFaults(node, path, listing) : [];
  }),
];

/** Where the route of a refused tool still works, and what gives agents one of their own. */
export const SEPARATE_TOOL =
  'Or keep the route on HTTP (omit mcp) and give agents their own tool in mcp/tools/ that calls the same function: vp exec nube gen tool <name>.';

/** Refuses a tool whose listed input a host would refuse, naming every such field and what to write instead. */
export const checkToolInput = (operation: string, tool: string, input: TSchema): void => {
  const faults = toolInputFaults(toolInputSchema(input));
  if (faults.length === 0) {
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
      SEPARATE_TOOL,
      'The MCP guide lists what a tool input may hold under "Write an input every host reads".',
    ].join('\n'),
  );
};
