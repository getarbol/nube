/**
 * What `nube gen route` writes: the contract of a route on the resource its path is about, and the function
 * of `lib/` that does the work, to fill in. The routes of one resource share its id and its schema.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { routeName, singular } from '../core/http/names';
import type { HttpMethod } from '../core/http/names';
import { segmentWords } from '../core/http/routes';
import { braces, extendModule, PRINT_WIDTH } from './module-text';
import type { Import } from './module-text';
import { routePath } from './prepare/files';
import { exportsConst, exportsType } from './prepare/source';

/** Where a route and its resource take Nube from. */
const PACKAGE = '@arbol-ai/nube';

/** The resource a path is about: `/v1/task-lists/$listId` is about a `TaskList`. */
interface Resource {
  /** Its module in `lib/`, `task-lists`. */
  module: string;
  /** Its id's prefix and its `object`, `task_list`. */
  prefix: string;
  /** Its schema, `TaskList`, whose id is `TaskListId`. */
  schema: string;
  /** The path parameter that names one of them, `listId`; none when the path is the whole collection's. */
  member: Parent | undefined;
  /** The path's other parameters. */
  parents: readonly Parent[];
}
/** A path parameter that names what the resource is under: `projectId`, of `projects/$projectId/notes`. */
interface Parent {
  key: string;
  /**
   * The module of `lib/` that has its ids, their name there and whether that is a type too. None when the
   * project says nothing about them.
   */
  kind?: { module: string; name: string; isType: boolean };
}

/** The lines of a route between its description and its end, and what it takes to write them. */
export interface RouteSketch {
  /** The contract and the handler. */
  lines: string[];
  /** What the route imports, besides `defineHandler`. */
  imports: Import[];
  /** What the route's resource has in `lib/` once it is written. */
  library: LibraryModule[];
  /** The function that does the work, when it is not the handler itself. */
  calls?: string;
}
/** A module of `lib/` that a new route writes or adds to. */
interface LibraryModule {
  /** Its path in the project, `lib/notes/schemas.ts`. */
  path: string;
  /** What it did not have: `NoteId`, `Note` and `CreateNote`. */
  names: string[];
  text: string;
  isNew: boolean;
}

/** Words in PascalCase: `task` and `list` are `TaskList`. */
const pascalCase = (words: readonly string[]): string =>
  words.map((word) => `${word.charAt(0).toUpperCase()}${word.slice(1)}`).join('');

/** The parameter a file segment names, `noteId` for `$noteId`. */
const parameterName = (segment = ''): string | undefined =>
  segment.startsWith('$') ? segment.slice(1) : undefined;

/**
 * Whether a path ends in what one member does or has, `$noteId/archive`, rather than in a collection of its
 * own.
 */
export const isUnderMember = (segments: readonly string[]): boolean => {
  const last = segmentWords(segments.at(-1) ?? '').at(-1) ?? '';
  return (
    !parameterName(segments.at(-1)) && Boolean(parameterName(segments.at(-2))) && singular(last) === last
  );
};

/** Whether the project imports its `lib/` as `#lib/`, as a new project does. */
const importsLibrary = (root: string): boolean => {
  const manifest = join(root, 'package.json');
  return existsSync(manifest) && readFileSync(manifest, 'utf-8').includes('"#lib/*"');
};

/**
 * Where `lib/` has a resource: its schemas, and the functions that its routes call. A new one gets a folder.
 * One that is a file, `lib/notes.ts`, keeps both there until somebody divides it.
 */
const findPlace = (root: string, module: string): { schemas: string; functions: string } => {
  const isFile = !existsSync(join(root, 'lib', module)) && existsSync(join(root, 'lib', `${module}.ts`));
  return isFile
    ? { schemas: module, functions: module }
    : { schemas: `${module}/schemas`, functions: `${module}/${module}` };
};

/**
 * What a collection holds, by its segment: `task-lists` holds a `TaskList`. Undefined for a segment that is
 * no collection.
 */
const readCollection = (collection: string): Pick<Resource, 'module' | 'prefix' | 'schema'> | undefined => {
  const words = segmentWords(collection);
  const last = words.at(-1) ?? '';
  const one = [...words.slice(0, -1), singular(last)];
  const prefix = one.join('_');
  return collection.startsWith('$') || singular(last) === last || !/^[a-z]+(?:_[a-z]+)*$/v.test(prefix)
    ? undefined
    : { module: words.join('-'), prefix, schema: pascalCase(one) };
};

/** The parameters of some segments, each with the kind of its ids when a module of `lib/` has it. */
const listParents = (root: string, segments: readonly string[]): Parent[] =>
  segments.flatMap((segment, at) => {
    const key = parameterName(segment);
    const kind = readCollection(segments[at - 1] ?? '');
    if (!key || !kind) {
      return key ? [{ key }] : [];
    }
    const module = findPlace(root, kind.module).schemas;
    const file = join(root, 'lib', `${module}.ts`);
    const name = `${kind.schema}Id`;
    const isDeclared = importsLibrary(root) && existsSync(file) && exportsConst(root, file, name);
    return [isDeclared ? { key, kind: { module, name, isType: exportsType(root, file, name) } } : { key }];
  });

/** The resource of a path that ends in a collection or in one of its members; undefined for any other path. */
const findResource = (root: string, segments: readonly string[]): Resource | undefined => {
  const key = parameterName(segments.at(-1));
  const kind = readCollection(segments.at(key ? -2 : -1) ?? '');
  if (!kind) {
    return undefined;
  }
  const module = findPlace(root, kind.module).schemas;
  const file = join(root, 'lib', `${module}.ts`);
  const name = `${kind.schema}Id`;
  return {
    ...kind,
    // A module that this command writes has the type of its ids too.
    member: key
      ? { key, kind: { module, name, isType: !existsSync(file) || exportsType(root, file, name) } }
      : undefined,
    parents: listParents(root, segments.slice(0, key ? -1 : undefined)),
  };
};

/** The schema of a resource, named by its `$id`, as the formatter writes it. */
const schemaLines = (schema: string): string[] => {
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

/** The input field of a path parameter: an id of its kind, or a text when the project says nothing about it. */
const identifier = ({ key, kind }: Parent): string =>
  kind ? `${key}: ${kind.name}.schema` : `${key}: t.String({ description: 'Resource identifier.' })`;
/** The type of a path parameter in code: `NoteId`, or text when its module gives no type that name. */
const parameterType = ({ kind }: Parent): string => (kind?.isType ? kind.name : 'string');
/** What the fields of some parameters are written with. */
const parentImports = (parents: readonly Parent[]): Import[] =>
  parents.map(({ kind }) =>
    kind ? { from: `#lib/${kind.module}`, names: [kind.name] } : { from: PACKAGE, names: ['t'] },
  );

/** A declaration that a module of a resource has or gets: its lines, and what they import. */
interface Declaration {
  name: string;
  lines: string[];
  imports: Import[];
}
/** A schema and its type, of one name. */
const schemaDeclaration = (
  name: string,
  comment: string,
  written: readonly string[],
  imports: Import[],
): Declaration => ({
  name,
  lines: [`/** ${comment} */`, ...written, `export type ${name} = Static<typeof ${name}>;`],
  imports: [...imports, { from: PACKAGE, names: ['Static'], isType: true }],
});

/** What every resource has: its id and its schema. */
const resourceDeclarations = ({ prefix, schema }: Resource): Declaration[] => [
  {
    name: `${schema}Id`,
    lines: [
      `/** Ids such as ${prefix}_01jfw8c3zqe5s9t0hbg2mz8x4k, which sort by when they were made. */`,
      `export const ${schema}Id = defineId('${prefix}');`,
      `export type ${schema}Id = TypeId<'${prefix}'>;`,
    ],
    imports: [
      { from: PACKAGE, names: ['defineId'] },
      { from: PACKAGE, names: ['TypeId'], isType: true },
    ],
  },
  schemaDeclaration(
    schema,
    'What every route and tool answers. Add its fields here, each with a description.',
    schemaLines(schema),
    [{ from: PACKAGE, names: ['t'] }],
  ),
];

/** What one operation of a resource takes and answers. */
interface Operation {
  /** The schema that its input or its output adds to those of the resource. */
  declaration?: Declaration;
  /** What the function takes after the context, each with its type: `input: CreateNote`. */
  takes: { name: string; type: string; imports?: Import[] }[];
  /** The type of what it answers; none for the rows of a query, whose type is the query's. */
  answers?: string;
  /** The lines of its contract. */
  contract: string[];
  /** The names of the contract that are not of the resource. */
  imports: Import[];
}

/** The input of an operation as a schema of its own, `CreateNote`, with what the path names in it. */
const inputSchema = (name: string, comment: string, parents: readonly Parent[]): Declaration =>
  schemaDeclaration(
    name,
    comment,
    parents.length > 0
      ? braces('', `export const ${name} = t.Object(`, parents.map(identifier), ');')
      : [`export const ${name} = t.Object({});`],
    [{ from: PACKAGE, names: ['t'] }, ...parentImports(parents)],
  );

/** A page of a collection, newest first. */
const listOperation = ({ schema, parents }: Resource, name: string): Operation => ({
  declaration: schemaDeclaration(
    name,
    'What a page is asked by. Add a filter here, each optional.',
    parents.length > 0
      ? braces('', `export const ${name} = ListQuery(${schema}Id, `, parents.map(identifier), ');')
      : [`export const ${name} = ListQuery(${schema}Id);`],
    [{ from: PACKAGE, names: ['ListQuery'] }, ...parentImports(parents)],
  ),
  takes: [
    {
      name: 'page',
      type: `Page<${schema}Id>`,
      imports: [{ from: PACKAGE, names: ['Page'], isType: true }],
    },
    ...(parents.length > 0 ? [{ name: 'input', type: name }] : []),
  ],
  contract: [`  input: ${name},`, `  output: List(${schema}),`],
  imports: [{ from: PACKAGE, names: ['List'] }],
});

/** A new member of a collection. */
const createOperation = ({ schema, parents }: Resource, name: string): Operation => ({
  declaration: inputSchema(
    name,
    'What a new one takes. Add its fields here, each with a description.',
    parents,
  ),
  takes: [{ name: 'input', type: name }],
  answers: schema,
  contract: ['  http: { successStatus: 201 },', `  input: ${name},`, `  output: ${schema},`],
  imports: [],
});

/** A member that changes in some of its fields. */
const updateOperation = ({ schema, parents }: Resource, name: string, member: Parent): Operation => ({
  declaration: inputSchema(
    name,
    name.startsWith('Replace')
      ? 'What replaces one. Add its fields here, each with a description.'
      : 'What a change takes. Add the fields that may change here, each optional.',
    [...parents, member],
  ),
  takes: [{ name: 'input', type: name }],
  answers: schema,
  contract: [`  input: ${name},`, `  output: ${schema},`],
  imports: [],
});

/** A member that is read, deleted or acted on: its id says it all. */
const memberOperation = ({ schema, parents }: Resource, method: string, member: Parent): Operation => {
  const parameters = [...parents, member];
  const deleted = `Deleted${schema}`;
  const answer = method === 'delete' ? deleted : schema;
  return {
    ...(method === 'delete'
      ? {
          declaration: schemaDeclaration(
            deleted,
            'What a delete answers.',
            [`export const ${deleted} = Deleted(${schema}Id);`],
            [{ from: PACKAGE, names: ['Deleted'] }],
          ),
        }
      : {}),
    takes: [
      parents.length > 0
        ? {
            name: 'input',
            type: `{ ${parameters.map((one) => `${one.key}: ${parameterType(one)}`).join('; ')} }`,
            imports: parents.flatMap(({ kind }) =>
              kind?.isType ? [{ from: `#lib/${kind.module}`, names: [kind.name], isType: true }] : [],
            ),
          }
        : { name: member.key, type: parameterType(member) },
    ],
    answers: answer,
    contract: [...braces('  ', 'input: ', parameters.map(identifier), ','), `  output: ${answer},`],
    imports: parentImports(parents),
  };
};

/** What a route on a resource does, or undefined for a method the conventions give no meaning there. */
const planOperation = (resource: Resource, method: string, name: string): Operation | undefined => {
  const { member } = resource;
  const input = pascalCase([name]);
  if (!member) {
    const operations = new Map([
      ['get', listOperation],
      ['post', createOperation],
    ]);
    return operations.get(method)?.(resource, input);
  }
  if (method === 'patch' || method === 'put') {
    return updateOperation(resource, input, member);
  }
  return method === 'post' ? undefined : memberOperation(resource, method, member);
};

/** The function that does the work. Until somebody writes it, it fails: an empty list would read as the truth. */
const functionDeclaration = (
  name: string,
  call: string,
  { takes, answers }: Operation,
  schemas: Import[],
): Declaration => {
  const parameters = ['_context: Context', ...takes.map((one) => `_${one.name}: ${one.type}`)];
  const answer = answers ? `: Promise<${answers}>` : '';
  const line = `export const ${name} = (${parameters.join(', ')})${answer} => {`;
  const says = answers
    ? 'Read and write only what is of `auth.organizationId`.'
    : 'Read the rows of `auth.organizationId`, with `...page`.';
  return {
    name,
    lines: [
      `/** ${call}. ${says} */`,
      ...(line.length <= PRINT_WIDTH
        ? [line]
        : [`export const ${name} = (`, ...parameters.map((one) => `  ${one},`), `)${answer} => {`]),
      `  throw new Error('${name} is not written yet.');`,
      '};',
    ],
    imports: [
      { from: PACKAGE, names: ['Context'], isType: true },
      ...schemas,
      ...takes.flatMap(({ imports = [] }) => imports),
    ],
  };
};

/** A module of `lib/` with the declarations it lacks, or none when it has them all. */
const extendLibrary = (
  root: string,
  module: string,
  declarations: readonly Declaration[],
): LibraryModule | undefined => {
  const path = join('lib', `${module}.ts`);
  const file = join(root, path);
  const isNew = !existsSync(file);
  const missing = declarations.filter(({ name }) => isNew || !exportsConst(root, file, name));
  let text = isNew ? '' : readFileSync(file, 'utf-8');
  for (const { imports, lines } of missing) {
    // What a module declares it does not import.
    const others = imports.filter(({ from }) => from !== `#lib/${module}`);
    text = extendModule(text, others, lines);
  }
  return missing.length > 0 ? { path, names: missing.map(({ name }) => name), text, isNew } : undefined;
};

/** The names of a text among some, in their order. */
const namesIn = (text: string, names: readonly string[]): string[] =>
  names.filter((name) => new RegExp(`\\b${name}\\b`, 'v').test(text));

/** A route whose function is in `lib/`, or undefined when the module of its name there holds something else. */
const operationSketch = (
  root: string,
  resource: Resource,
  { name, call }: { name: string; call: string },
  operation: Operation,
): RouteSketch | undefined => {
  const place = findPlace(root, resource.module);
  const schemaFile = join(root, 'lib', `${place.schemas}.ts`);
  const owned = resourceDeclarations(resource);
  if (existsSync(schemaFile) && !owned.every((one) => exportsConst(root, schemaFile, one.name))) {
    return undefined;
  }
  const { declaration, takes, answers, contract, imports } = operation;
  const schemas = [...owned, ...(declaration ? [declaration] : [])];
  const names = schemas.map((one) => one.name);
  const isDivided = place.schemas !== place.functions;
  const work = functionDeclaration(
    name,
    call,
    operation,
    isDivided
      ? [
          {
            from: './schemas',
            names: namesIn([answers, ...takes.map(({ type }) => type)].join(' '), names),
            isType: true,
          },
        ]
      : [],
  );
  const library = isDivided
    ? [extendLibrary(root, place.schemas, schemas), extendLibrary(root, place.functions, [work])]
    : [extendLibrary(root, place.schemas, [...schemas, work])];
  const passed = takes.map(({ name: taken }) => (/^(?:page|input)$/v.test(taken) ? taken : `input.${taken}`));
  const received = passed.map((one) => one.split('.', 1)[0]);
  return {
    calls: name,
    lines: [
      ...contract,
      `  handler: ({ ${received.join(', ')}, ...context }) => ${name}(${['context', ...passed].join(', ')}),`,
    ],
    imports: [
      ...imports,
      { from: `#lib/${place.schemas}`, names: namesIn(contract.join('\n'), names) },
      { from: `#lib/${place.functions}`, names: [name] },
    ],
    library: library.filter((one) => one !== undefined),
  };
};

/** Any other route: its path parameters answered back, or nothing when it has none. */
const plainSketch = (root: string, segments: readonly string[]): RouteSketch => {
  const parameters = listParents(root, segments);
  const fields = parameters.map(identifier);
  return {
    lines:
      fields.length > 0
        ? [
            ...braces('  ', 'input: ', fields, ','),
            ...braces('  ', 'output: ', fields, ','),
            '  handler: ({ input }) => input,',
          ]
        : ['  handler() {},'],
    imports: parentImports(parameters),
    library: [],
  };
};

/**
 * The route a new file starts from, for its method and its path as file segments, and what its resource gets
 * in `lib/`. A resource whose module there holds something else is its author's: its route is a plain one.
 */
export const sketchRoute = (
  root: string,
  segments: readonly string[],
  method: string,
  call: string,
): RouteSketch => {
  // `POST /v1/notes/{noteId}/archive` changes the note and answers it.
  const isAction = method === 'post' && isUnderMember(segments);
  const resource = importsLibrary(root)
    ? findResource(root, isAction ? segments.slice(0, -1) : segments)
    : undefined;
  const name = routeName(method.toUpperCase() as HttpMethod, routePath(segments.join('/')));
  const operation = resource && planOperation(resource, isAction ? 'action' : method, name);
  return (
    (operation && operationSketch(root, resource, { name, call }, operation)) ?? plainSketch(root, segments)
  );
};
