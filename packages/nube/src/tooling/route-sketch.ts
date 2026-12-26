/**
 * What `nube gen route` writes: the contract of a route as the API conventions have it, on the resource its path is
 * about, with a handler to write. The routes of one resource share its id and its schema in `lib/`.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { singular } from '../core/http/names';
import { segmentWords } from '../core/http/routes';
import { exportsConst } from './prepare/source';

/** The widest line the project's formatter writes, in characters. */
export const PRINT_WIDTH = 110;

/** `head{ a, b }tail`, as the formatter writes it: on one line when it fits, otherwise one entry per line. */
const braces = (indent: string, head: string, entries: readonly string[], tail: string): string[] => {
  const line = `${indent}${head}{ ${entries.join(', ')} }${tail}`;
  if (line.length <= PRINT_WIDTH) {
    return [line];
  }
  const entryLines = entries.map((entry) => `${indent}  ${entry},`);
  return [`${indent}${head}{`, ...entryLines, `${indent}}${tail}`];
};

/** The resource a path is about: `/v1/task-lists/$listId` is about a `TaskList`. */
interface Resource {
  /** Its module in `lib/`, `task-lists`. */
  module: string;
  /** Its id's prefix and its `object`, `task_list`. */
  prefix: string;
  /** Its schema, `TaskList`, whose id is `TaskListId`. */
  schema: string;
  /** The path parameter that names one of them, `listId`; none when the path is the whole collection's. */
  id: string | undefined;
  /** The path's other parameters. */
  parents: readonly string[];
}

/** The lines of a route between its description and its end, and the names it imports. */
export interface RouteSketch {
  /** From `@arbol-ai/nube`, besides `defineHandler`. */
  uses: string[];
  /** The contract and the handler. */
  lines: string[];
  /** The resource's module and the names the route takes from it, with its text when the project has none yet. */
  library?: { module: string; names: string[]; text?: string };
}

/** Words in PascalCase: `task` and `list` are `TaskList`. */
const pascalCase = (words: readonly string[]): string =>
  words.map((word) => `${word.charAt(0).toUpperCase()}${word.slice(1)}`).join('');

/** The parameter a file segment names, `noteId` for `$noteId`. */
const parameterOf = (segment = ''): string | undefined =>
  segment.startsWith('$') ? segment.slice(1) : undefined;

/** Whether a path ends in what one member does or has, `$noteId/archive`, rather than in a collection of its own. */
export const isUnderMember = (segments: readonly string[]): boolean => {
  const last = segmentWords(segments.at(-1) ?? '').at(-1) ?? '';
  return !parameterOf(segments.at(-1)) && Boolean(parameterOf(segments.at(-2))) && singular(last) === last;
};

/** The resource of a path that ends in a collection or in one of its members; undefined for any other path. */
const resourceOf = (segments: readonly string[]): Resource | undefined => {
  const id = parameterOf(segments.at(-1));
  const collection = segments.at(id ? -2 : -1) ?? '';
  const words = segmentWords(collection);
  const last = words.at(-1) ?? '';
  const one = [...words.slice(0, -1), singular(last)];
  const prefix = one.join('_');
  if (collection.startsWith('$') || singular(last) === last || !/^[a-z]+(?:_[a-z]+)*$/.test(prefix)) {
    return undefined;
  }
  const parents = segments.slice(0, id ? -1 : undefined).flatMap((segment) => parameterOf(segment) ?? []);
  return { module: words.join('-'), prefix, schema: pascalCase(one), id, parents };
};

/** The schema of a resource, named by its `$id`, as the formatter writes it. */
const schemaOf = (schema: string): string[] => {
  const fields = [`id: ${schema}Id.schema`, `object: ${schema}Id.object`];
  const line = `export const ${schema} = t.Object({ ${fields.join(', ')} }, { $id: '${schema}' });`;
  return line.length <= PRINT_WIDTH
    ? [line]
    : [
        `export const ${schema} = t.Object(`,
        ...braces('  ', '', fields, ','),
        `  { $id: '${schema}' }`,
        ');',
      ];
};

/** The module every route and tool of a resource shares: its id and its schema. */
const resourceModule = ({ prefix, schema }: Resource): string =>
  [
    "import { defineId, t } from '@arbol-ai/nube';",
    "import type { Static } from '@arbol-ai/nube';",
    '',
    `/** Ids such as ${prefix}_01jfw8c3zqe5s9t0hbg2mz8x4k, which sort by when they were made. */`,
    `export const ${schema}Id = defineId('${prefix}');`,
    '',
    '/** What every route and tool answers. Add its fields here, each with a description. */',
    ...schemaOf(schema),
    `export type ${schema} = Static<typeof ${schema}>;`,
    '',
  ].join('\n');

/** The input field of a path parameter the project says nothing about. */
const identifier = (key: string): string => `${key}: t.String({ description: 'Resource identifier.' })`;

/** `input: { … }`, or nothing when the route takes none. */
const inputOf = (fields: readonly string[]): string[] =>
  fields.length ? braces('  ', 'input: ', fields, ',') : [];

/** A handler nobody wrote yet fails: an empty list or a delete that deleted nothing would read as the truth. */
const UNWRITTEN = ['  handler() {', "    throw new Error('This handler is not written yet.');", '  },'];

/** A page of a collection, newest first. */
const listSketch = ({ schema, parents }: Resource): RouteSketch => {
  const input = parents.length
    ? braces('  ', `input: ListQuery(${schema}Id, `, parents.map(identifier), '),')
    : [`  input: ListQuery(${schema}Id),`];
  return { uses: ['List', 'ListQuery'], lines: [...input, `  output: List(${schema}),`, ...UNWRITTEN] };
};

/** A new member of a collection. */
const createSketch = ({ schema, parents }: Resource): RouteSketch => ({
  uses: [],
  lines: [
    '  http: { successStatus: 201 },',
    ...inputOf(parents.map(identifier)),
    `  output: ${schema},`,
    ...UNWRITTEN,
  ],
});

/** One member of a collection: read, changed or, with `deleted`, gone. */
const memberSketch = ({ schema, id, parents }: Resource, deleted: boolean): RouteSketch => ({
  uses: deleted ? ['Deleted'] : [],
  lines: [
    ...inputOf([...parents.map(identifier), `${id}: ${schema}Id.schema`]),
    `  output: ${deleted ? `Deleted(${schema}Id)` : schema},`,
    ...UNWRITTEN,
  ],
});

/** A route on a resource, or undefined for a method the conventions give no meaning there. */
const resourceSketch = (resource: Resource, method: string): RouteSketch | undefined => {
  if (resource.id) {
    return method === 'post' ? undefined : memberSketch(resource, method === 'delete');
  }
  const sketches = new Map([
    ['get', listSketch],
    ['post', createSketch],
  ]);
  return sketches.get(method)?.(resource);
};

/** Any other route: its path parameters answered back, or nothing when it has none. */
const plainSketch = (segments: readonly string[]): RouteSketch => {
  const fields = segments.flatMap((segment) => parameterOf(segment) ?? []).map(identifier);
  if (!fields.length) {
    return { uses: [], lines: ['  handler() {},'] };
  }
  const contract = [...inputOf(fields), ...braces('  ', 'output: ', fields, ',')];
  return { uses: ['t'], lines: [...contract, '  handler: ({ input }) => input,'] };
};

/** Whether the project imports its `lib/` as `#lib/`, as a new project does. */
const importsLibrary = (root: string): boolean => {
  const manifest = join(root, 'package.json');
  return existsSync(manifest) && readFileSync(manifest, 'utf-8').includes('"#lib/*"');
};

/**
 * The route a new file starts from, for its method and its path as file segments. A resource whose module in `lib/`
 * holds something else is its author's: its route is a plain one.
 */
export const sketchRoute = (root: string, segments: readonly string[], method: string): RouteSketch => {
  // `POST /v1/notes/{noteId}/archive` changes the note and answers it.
  const isAction = method === 'post' && isUnderMember(segments);
  const resource = importsLibrary(root) ? resourceOf(isAction ? segments.slice(0, -1) : segments) : undefined;
  const sketch = resource && resourceSketch(resource, isAction ? 'patch' : method);
  if (!sketch) {
    return plainSketch(segments);
  }
  const { module, schema, parents } = resource;
  const names = [schema, `${schema}Id`].filter((name) =>
    sketch.lines.some((line) => new RegExp(`\\b${name}\\b`).test(line))
  );
  const uses = parents.length ? [...sketch.uses, 't'] : sketch.uses;
  const file = join(root, 'lib', `${module}.ts`);
  if (!existsSync(file)) {
    return { ...sketch, uses, library: { module, names, text: resourceModule(resource) } };
  }
  return names.every((name) => exportsConst(root, file, name))
    ? { ...sketch, uses, library: { module, names } }
    : plainSketch(segments);
};
