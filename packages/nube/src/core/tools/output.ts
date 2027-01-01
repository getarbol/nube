/**
 * An operation's output as an MCP tool lists it. A client compiles its `outputSchema`, so one that does not
 * compile fails every call of the tool.
 */
import type { TSchema } from 'typebox';

import { isRecord } from '../internal/checks';
import { localDefinition, refersOutside, schemaPlaces, standaloneSchema } from '../schemas/bundle';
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
export const toolOutputSchema = (output: TSchema): ToolOutputSchema =>
  listings.getOrInsertComputed(output, () => ({
    ...(standaloneSchema(output) as JsonSchema),
    type: 'object',
  }));

/** The note of a list whose length FHIR leaves open, which `/fhir` writes. */
const FHIR_MAX = 'x-fhir-max';

/** Whether a schema admits the one string `value` and nothing else. */
const admitsOnly = (node: unknown, literal: string): boolean =>
  isRecord(node) &&
  (node.const === literal ||
    (Array.isArray(node.enum) && node.enum.length === 1 && node.enum[0] === literal));

/** How an agent asks for the next page of each kind of page: the input's field, and what writes that input. */
const PAGES = {
  list: { page: 'List', cursor: 'startingAfter', fix: 'the input as ListQuery(ItemId, { …filters })' },
  search_result: { page: 'SearchResult', cursor: 'page', fix: 'the input as SearchQuery({ …fields })' },
} as const;
/** A list that says its `nextPage`, such as a feed of changes, goes on from it and not from an item. */
const FEED = {
  page: 'List with a nextPage',
  cursor: 'page',
  fix: 'the input with a bounded limit and a page',
} as const;
type Page = (typeof PAGES)[keyof typeof PAGES] | typeof FEED;

/** The kind of page an object schema is, a `List` or a `SearchResult`, or undefined for any other object. */
const findPageKind = (node: JsonSchema): Page | undefined => {
  const fields = isRecord(node.properties) ? node.properties : {};
  if (!('data' in fields && 'hasMore' in fields)) {
    return undefined;
  }
  return 'nextPage' in fields && admitsOnly(fields.object, 'list')
    ? FEED
    : Object.entries(PAGES).find(([object]) => admitsOnly(fields.object, object))?.[1];
};

/**
 * Whether a tool's input asks for pages: a bounded `limit`, and the field that says where the next one
 * starts.
 */
const takesPages = (input: JsonSchema, { cursor }: Page): boolean => {
  const fields = isRecord(input.properties) ? input.properties : {};
  const { limit } = fields;
  return isRecord(limit) && typeof limit.maximum === 'number' && cursor in fields;
};

/** Every schema in an output listing a client cannot compile, in the order the schema declares it. */
const compileFaults = (listing: JsonSchema): ToolOutputFault[] =>
  schemaPlaces(listing, 'output').flatMap(({ node, path }) =>
    isRecord(node) && refersOutside(node, listing)
      ? [
          {
            path,
            problem: `a reference to ${JSON.stringify(node.$ref)}, a schema outside the listing, which MCP forbids a client to fetch`,
            fix: 'the schema itself, or a t.Cyclic definition, which lists under $defs',
          },
        ]
      : [],
  );

/** Why an agent cannot page or bound one list at the root of an output, or undefined when it can. */
const listFault = (name: string, page: Page | undefined, input: JsonSchema): ToolOutputFault | undefined => {
  if (!page) {
    return {
      path: `output.${name}`,
      problem:
        'a list with no bound, which can outgrow what a host passes to its model (Claude Code keeps 25,000 tokens of a tool result) and be cut off where the agent cannot tell',
      fix: 'output: List(Item) with input: ListQuery(ItemId), or t.Array(item, { maxItems }) when the domain bounds it',
    };
  }
  if (takesPages(input, page)) {
    return undefined;
  }
  return {
    path: `output.${name}`,
    problem: `a page of a ${page.page}, but the input takes no limit or ${page.cursor}, so an agent cannot ask for the next page`,
    fix: page.fix,
  };
};

/**
 * The names of an object's fields that hold a list with no `maxItems`. One that FHIR leaves open, such as the
 * names of a patient, is a part of what the resource says and no collection to page.
 */
const unboundedLists = (member: JsonSchema, listing: JsonSchema): string[] => {
  const fields = Object.entries(isRecord(member.properties) ? member.properties : {});
  const unbounded = fields.filter(([, field]) => {
    const schema = isRecord(field) ? localDefinition(field, listing) : undefined;
    return (
      schema &&
      [schema.type].flat().includes('array') &&
      typeof schema.maxItems !== 'number' &&
      schema[FHIR_MAX] === undefined
    );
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
    return names.map((name) => listFault(name, name === 'data' ? findPageKind(member) : undefined, input));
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
  if (faults.length === 0) {
    return;
  }
  throw new TypeError(
    [
      `Operation "${operation}": agents cannot use the output of its MCP tool "${tool}" as declared.`,
      ...faults.map(({ path, problem, fix }) => `  ${path}: ${problem}. Write ${fix}.`),
      'Or keep the route on HTTP (omit mcp) and give agents their own tool in mcp/tools/ that calls the same function: vp exec nube gen tool <name>.',
      'The MCP guide covers this under "Answer what an agent can use".',
    ].join('\n'),
  );
};
