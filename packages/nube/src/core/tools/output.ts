/**
 * An operation's output as an MCP tool lists it, and the rules that keep it usable by an agent. A client
 * compiles a tool's `outputSchema` to check each result, so a schema that does not compile fails every call
 * of the tool.
 */
import type { TSchema } from 'typebox';

import { isRecord } from '../internal/checks';
import {
  JSON_TYPES,
  localDefinition,
  patternError,
  refersOutside,
  standaloneSchema,
  walkSchema,
} from '../schemas/bundle';
import type { JsonSchema } from '../schemas/bundle';
import { toolInputSchema } from './input';
import type { ToolInputFault } from './input';

/** A tool's `outputSchema`: an object at the root, as MCP requires. */
export type ToolOutputSchema = JsonSchema & { type: 'object' };

/** One thing in a tool's output that a client cannot compile or an agent cannot page. */
export type ToolOutputFault = ToolInputFault;

/** Each operation output's listing, built once: an application's operations never change. */
const listings = new WeakMap<TSchema, ToolOutputSchema>();

/** An operation's output as a tool's `outputSchema`: self-contained, with an object at the root. */
export const toolOutputSchema = (output: TSchema): ToolOutputSchema => {
  const known = listings.get(output);
  if (known) {
    return known;
  }
  const listing = {
    ...(standaloneSchema(output) as JsonSchema),
    type: 'object',
  } as ToolOutputSchema;
  listings.set(output, listing);
  return listing;
};

/** Whether a schema admits the one string `value` and nothing else. */
const admitsOnly = (node: unknown, literal: string): boolean =>
  isRecord(node) &&
  (node.const === literal ||
    (Array.isArray(node.enum) && node.enum.length === 1 && node.enum[0] === literal));

/** Whether an object schema is a `List`: `object: 'list'`, `data` and `hasMore`. */
const isList = (node: JsonSchema): boolean => {
  const fields = isRecord(node.properties) ? node.properties : {};
  return admitsOnly(fields.object, 'list') && 'data' in fields && 'hasMore' in fields;
};

/** Whether a tool's input takes a list query: a bounded `limit` and `startingAfter`. */
const takesListQuery = (input: JsonSchema): boolean => {
  const fields = isRecord(input.properties) ? input.properties : {};
  const { limit } = fields;
  return isRecord(limit) && typeof limit.maximum === 'number' && 'startingAfter' in fields;
};

/** Every schema in an output listing a client cannot compile, in the order the schema declares it. */
const compileFaults = (listing: JsonSchema): ToolOutputFault[] => {
  const faults: ToolOutputFault[] = [];
  walkSchema(listing, 'output', (node, path) => {
    if (!isRecord(node)) {
      return;
    }
    const foreign = [node.type].flat().filter((type) => type !== undefined && !JSON_TYPES.has(type));
    if (foreign.length) {
      faults.push({
        path,
        problem: `the type ${foreign.map((type) => JSON.stringify(type)).join(', ')}, which JSON has no value for: MCP requires a valid JSON Schema, and a client that compiles it to check results fails every call`,
        fix: 'a string, number, integer, boolean, array or object: an RFC 3339 string for a time, base64 text for bytes',
      });
    }
    if (refersOutside(node, listing)) {
      faults.push({
        path,
        problem: `a reference to ${JSON.stringify(node.$ref)}, a schema outside the listing, which MCP forbids a client to fetch`,
        fix: 'the schema itself, or a t.Cyclic definition, which lists under $defs',
      });
    }
    const invalid = patternError(node.pattern);
    if (invalid !== undefined) {
      faults.push({
        path,
        problem: `a pattern that is no regular expression (${invalid}): a client cannot compile it`,
        fix: 'a pattern new RegExp(pattern, "u") accepts',
      });
    }
  });
  return faults;
};

/** Why an agent cannot page or bound one list at the root of an output, or undefined when it can. */
const listFault = (name: string, isPage: boolean, input: JsonSchema): ToolOutputFault | undefined => {
  if (!isPage) {
    return {
      path: `output.${name}`,
      problem:
        'a list with no bound, which can outgrow what a host passes to its model (Claude Code keeps 25,000 tokens of a tool result) and be cut off where the agent cannot tell',
      fix: 'output: List(Item) with input: ListQuery(ItemId), or t.Array(item, { maxItems }) when the domain bounds it',
    };
  }
  if (takesListQuery(input)) {
    return undefined;
  }
  return {
    path: `output.${name}`,
    problem:
      'a page of a List, but the input takes no limit or startingAfter, so an agent cannot ask for the next page',
    fix: 'the input as ListQuery(ItemId, { …filters })',
  };
};

/** The names of an object's fields that hold a list with no `maxItems`. */
const unboundedLists = (member: JsonSchema, listing: JsonSchema): string[] => {
  const fields = Object.entries(isRecord(member.properties) ? member.properties : {});
  const unbounded = fields.filter(([, field]) => {
    const schema = isRecord(field) ? localDefinition(field, listing) : undefined;
    return schema && [schema.type].flat().includes('array') && typeof schema.maxItems !== 'number';
  });
  return unbounded.map(([name]) => name);
};

/** Every list at the root of an output that an agent cannot page or bound. */
const listFaults = (listing: JsonSchema, input: JsonSchema): ToolOutputFault[] => {
  const root = localDefinition(listing, listing);
  const members = Array.isArray(root.anyOf)
    ? root.anyOf.filter(isRecord).map((member) => localDefinition(member, listing))
    : [root];
  const faults = members.flatMap((member) => {
    const names = unboundedLists(member, listing);
    return names.map((name) => listFault(name, isList(member) && name === 'data', input));
  });
  return faults.filter((fault) => fault !== undefined);
};

/** Everything in a tool's output a client cannot compile or an agent cannot page, given its listed input. */
export const toolOutputFaults = (listing: JsonSchema, input: JsonSchema): ToolOutputFault[] => {
  const schemaFaults = compileFaults(listing);
  const listShapeFaults = listFaults(listing, input);
  return [...schemaFaults, ...listShapeFaults];
};

/**
 * Refuses a tool whose output a client cannot compile or an agent cannot page, naming every such field and
 * what to write instead.
 */
export const checkToolOutput = (operation: string, tool: string, input: TSchema, output: TSchema): void => {
  const faults = toolOutputFaults(toolOutputSchema(output), toolInputSchema(input));
  if (!faults.length) {
    return;
  }
  throw new TypeError(
    [
      `Operation "${operation}": agents cannot use the output of its MCP tool "${tool}" as declared.`,
      ...faults.map(({ path, problem, fix }) => `  ${path}: ${problem}. Write ${fix}.`),
      'Or keep the route on HTTP (omit mcp) and give agents their own tool in mcp/tools/ that calls the same function: vp exec nube gen tool <name>.',
      'The MCP guide covers this under "Answer what an agent can use".',
    ].join('\n')
  );
};
