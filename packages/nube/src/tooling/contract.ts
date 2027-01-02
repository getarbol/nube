/**
 * Loads the application a project declares and writes what follows from it into `.nube/`: the names of its
 * operations, the OpenAPI document, the page of each operation, the browser's contract and the messages of
 * its errors.
 */
import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { isBuiltin } from 'node:module';
import { join } from 'node:path';

import { build, normalizePath, runnerImport } from 'vite';
import type { InlineConfig, Plugin, Rolldown } from 'vite';

import type { AppManifest, OperationShape } from '../core/application/manifest';
import { operationScopes } from '../core/application/manifest';
import { clientPath } from '../core/application/public-names';
import { answeredErrors, createOpenApi } from '../core/documents/openapi';
import { operationDocs } from '../core/documents/operation-docs';
import type { ErrorDefinition } from '../core/errors/errors';
import { problemType } from '../core/http/problems';
import { isRecord } from '../core/internal/checks';
import { holdsData } from '../core/schemas/bundle';
import { wireInput } from '../core/schemas/input';
import { workersStandInFile } from './create';
import type { PreparedProject } from './prepare';
import { relativeModule } from './prepare/discover';
import { namesModule } from './prepare/modules';

/** Writes a generated file, unless it already says the same: Vite reloads what changes. */
const emit = (root: string, name: string, content: string) => {
  const file = join(root, '.nube', name);
  if (existsSync(file)) {
    if (lstatSync(file).isSymbolicLink()) {
      throw new TypeError('Generated files cannot be symlinks.');
    }
    if (readFileSync(file, 'utf-8') === content) {
      return;
    }
  }
  writeFileSync(file, content);
};

/** An application of any project. */
type Application = AppManifest<unknown, unknown, Record<string, OperationShape>>;
/** What evaluating a project answers. */
export interface LoadedProject {
  /** The application the project declares. */
  app: Application;
  /** The project's own files it is made of. */
  files: readonly string[];
}
/** What loading an application needs of its preparation. */
type LoadedFrom = Pick<PreparedProject, 'directory' | 'operations'>;

/** Whether a stack's line is code of the project itself: neither a package nor what `.nube/` holds. */
const isProjectFrame = (root: string, line: string): boolean =>
  /^\s+at /v.test(line) &&
  line.includes(`${normalizePath(root)}/`) &&
  !/\/(?:node_modules|\.nube)\//v.test(line);

/**
 * A refusal, or an exception of the project's own code, by the file it comes from and the project's lines of
 * its stack. `NUBE_DEBUG=1` keeps the original as its cause.
 */
const located = (error: unknown, { directory, operations }: LoadedFrom): unknown => {
  if (!(error instanceof Error)) {
    return error;
  }
  const root = normalizePath(directory);
  const frames = (error.stack ?? '').split('\n').filter((line) => isProjectFrame(root, line));
  const named = /^Operation "([^"]+)"/v.exec(error.message)?.[1];
  const [, thrownIn] = frames[0]?.split(`${root}/`) ?? [];
  const file = operations.find(({ operation }) => operation === named)?.file ?? thrownIn?.replace(/\)$/v, '');
  const text = error.message.replaceAll(`${root}/`, '');
  const message = file && !text.includes(file) ? `${file}: ${text}` : text;
  // An error's cause is printed whole, with the frames this leaves out.
  const refusal = new TypeError(message, process.env.NUBE_DEBUG ? { cause: error } : {});
  refusal.stack = [`${error.name}: ${message}`, ...frames].join('\n');
  return refusal;
};

/** What a bundling that failed says first, at its file, line and column. */
const bundlingRefusal = (error: unknown, directory: string): unknown => {
  const [first] = (error as { errors?: Rolldown.RolldownError[] }).errors ?? [];
  if (!first) {
    return error;
  }
  const root = `${normalizePath(directory)}/`;
  const { file: path = first.id, line, column } = first.loc ?? {};
  const file = path && normalizePath(path).replace(root, '');
  // Its code comes before it and a picture of the source below, and an import that is not found repeats the file.
  const [said = ''] = first.message.replace(/^\[[^\]]+\] /v, '').split('\n   ╭');
  const text = said.trim().replace(` in ${file}`, '');
  const place = line === undefined ? file : `${file}:${line}:${(column ?? 0) + 1}`;
  const message = place ? `${place}: ${text}` : text;
  const refusal = new TypeError(message, process.env.NUBE_DEBUG ? { cause: error } : {});
  refusal.stack = `${refusal.name}: ${message}`;
  return refusal;
};

/**
 * Leaves the packages out of the module a project is evaluated as. One whose version is not the root's goes
 * in.
 */
const packagesOutside = (entry: string): Plugin => {
  /** The file the root has of each package. */
  const rootFiles = new Map<string, ReturnType<Rolldown.PluginContext['resolve']>>();
  return {
    name: 'nube:packages',
    enforce: 'pre',
    resolveId: {
      // A package's name, and neither a path nor a name of the project's own `imports`.
      filter: { id: /^(?![A-Za-z]:[\\\/])[^.\/#\0]/v },
      async handler(source, importer) {
        if (!importer) {
          return undefined;
        }
        if (isBuiltin(source)) {
          return { id: source, external: true };
        }
        const options = { skipSelf: true };
        const found = await this.resolve(source, importer, options);
        // Node loads a package's JavaScript. Its TypeScript goes in.
        if (!found || !/\.[cm]?js$/v.test(found.id)) {
          return found;
        }
        const fromRoot = rootFiles.getOrInsertComputed(source, () => this.resolve(source, entry, options));
        const rootFile = await fromRoot;
        return rootFile?.id === found.id ? { id: source, external: true } : found;
      },
    },
    transform: {
      // Vite's own reading of a JSON file that is broken says neither its name nor its line.
      filter: { id: /\.json$/v },
      handler(text) {
        try {
          // As Vite reads it: some editors begin a file with a byte order mark.
          JSON.parse(text.replace(/^\uFEFF/v, ''));
        } catch (error) {
          this.error(String(error));
        }
      },
    },
    // Vite says that a package is not found without its line.
    onLog(_level, log) {
      if (log.code === 'UNRESOLVED_IMPORT' && !log.id?.endsWith('?commonjs-external')) {
        this.error(log);
      }
    },
  };
};

/** A project's modules as one, which imports the packages they import. */
const bundled = async (root: string, entry: string, options: InlineConfig): Promise<Rolldown.OutputChunk> => {
  // As `runnerImport` reads them: for development, unless the process says otherwise, and with no `.env` file.
  process.env.NODE_ENV ??= 'development';
  const built = await build({
    ...options,
    mode: 'development',
    envDir: false,
    plugins: [packagesOutside(entry)],
    // The file of a package that `runnerImport` takes.
    ssr: { noExternal: true, resolve: { conditions: ['node', 'module-sync'], mainFields: [] } },
    build: {
      ssr: entry,
      write: false,
      target: 'esnext',
      rolldownOptions: { cwd: root, treeshake: false, output: { codeSplitting: false } },
    },
  });
  const [chunk] = (built as Rolldown.RolldownOutput).output;
  return chunk;
};

/** How Node evaluates a project's modules, with nothing of its `vite.config.ts`. */
const evaluation = (root: string): InlineConfig => ({
  root,
  configFile: false,
  logLevel: 'silent',
  resolve: {
    alias: { 'cloudflare:workers': workersStandInFile() },
  },
});

/** What one module of the project at `root` exports. */
export const loadModule = async (root: string, file: string): Promise<Readonly<Record<string, unknown>>> => {
  const { module } = await runnerImport<Record<string, unknown>>(join(root, file), evaluation(root));
  return module;
};

/**
 * Evaluates the application of `.nube/app.ts` in Node, as one module, which is several times faster than one
 * by one. When it throws, one by one says the file and the line.
 */
export const loadProject = async (prepared: LoadedFrom): Promise<LoadedProject> => {
  const { directory: root } = prepared;
  const options = evaluation(root);
  const evaluate = async (file: string, plugins: Plugin[] = []): Promise<LoadedProject> => {
    const { module, dependencies } = await runnerImport<{ app: Application }>(file, { ...options, plugins });
    return { app: module.app, files: dependencies };
  };
  const entry = join(root, '.nube/app.ts');
  const whole = normalizePath(join(root, '.nube/application.mjs'));
  // Nobody reads the lines of this module, so it says that it has no source map: making one takes a tenth of the time.
  const { code, moduleIds } = await bundled(root, entry, options).catch((error: unknown) => {
    throw bundlingRefusal(error, root);
  });
  let failure: unknown;
  try {
    const { app } = await evaluate(whole, [
      {
        name: 'nube:application',
        load: (id) => (id === whole ? { code, map: { mappings: '' } } : undefined),
      },
    ]);
    // A module read as text, `lib/terms.md?raw`, is the file without its query.
    return { app, files: moduleIds.map((id) => id.replace(/\?.*$/v, '')) };
  } catch (error) {
    failure = error;
  }
  // A stack says the lines of the source while source maps are on, and Vite turns off those it turned on before this reads it.
  process.setSourceMapsEnabled(true);
  const loaded = await evaluate(entry).catch((error: unknown) => {
    throw located(error, prepared);
  });
  const reason = failure instanceof Error ? failure.message : String(failure);
  console.warn(
    `nube: the application takes longer to load, module by module, because as one it throws: ${reason}`,
  );
  return loaded;
};

/** The keywords that explain a schema to people and agents, which no rule of a form reads. */
const PROSE: ReadonlySet<string> = new Set(['description', 'examples', 'title', '$comment']);
/** The keywords whose value names schemas by key, so a field called `title` is never taken for the keyword. */
const NAMED: ReadonlySet<string> = new Set(['properties', 'patternProperties', '$defs']);

/**
 * An input's rules without the words about them: the browser downloads every input of the API with its first
 * page.
 */
export const inputRules = (schema: unknown): unknown => {
  if (Array.isArray(schema)) {
    return schema.map(inputRules);
  }
  if (!isRecord(schema)) {
    return schema;
  }
  return Object.fromEntries(
    Object.entries(schema)
      .filter(([keyword]) => !PROSE.has(keyword))
      .map(([keyword, value]) =>
        NAMED.has(keyword) && isRecord(value)
          ? [keyword, Object.fromEntries(Object.entries(value).map(([name, one]) => [name, inputRules(one)]))]
          : [keyword, holdsData(keyword) ? value : inputRules(value)],
      ),
  );
};

/**
 * One route as a page calls it, `api.<group>.<method>`, and the file that declares it, which a task's own do
 * not have.
 */
interface CalledRoute {
  operation: string;
  /** Its group, the resources below it, if any, and its method. */
  path: readonly string[];
  file: string | undefined;
  /** What an editor says of the method, line by line. */
  words: readonly string[];
}

/** A name as the generated code writes it. */
const quote = (name: string): string => JSON.stringify(name);

/** Lines as a doc comment of the generated code, which no text of the project can close. */
const docComment = (indent: string, lines: readonly string[]): string[] => [
  `${indent}/**`,
  ...lines
    .flatMap((line) => line.replaceAll('*/', String.raw`*\/`).split('\n'))
    .map((line) => `${indent} * ${line}`.trimEnd()),
  `${indent} */`,
];

/**
 * What a page has to know of a route before it calls it: what it does, where, with which scopes and how it is
 * refused.
 */
const routeWords = (
  { http, description = '', errors = [], ...operation }: OperationShape,
  {
    base,
    definitions,
    source,
  }: { base: string; definitions: readonly ErrorDefinition[]; source: string | undefined },
): string[] => {
  const scopes = operationScopes(operation).map((scope) => `\`${scope}\``);
  const needed =
    scopes.length > 0
      ? `with ${scopes.join(operation.scopeMatch === 'all' ? ' and ' : ' or ')}`
      : 'for any verified caller';
  const refusals = definitions
    .filter(({ code }) => errors.includes(code))
    .map(({ code, status }) => `@throws \`${code}\` (${status})`);
  const tags = source ? [...refusals, `@see ${source}`] : refusals;
  const said = [description, '', `\`${http?.method} ${base}${http?.path}\`, ${needed}.`];
  return tags.length > 0 ? [...said, '', ...tags] : said;
};

/** The name of the interface that holds a group: `notes` is `NotesClient`. */
const groupType = (group: string): string =>
  `${group.charAt(0).toUpperCase()}${group.slice(1)}Client`.replaceAll(/\W/gv, '_').replace(/^\d/v, '_$&');

/** The lines of a client's interface: the methods of a resource, and the resources below it with theirs. */
const resourceLines = (routes: readonly CalledRoute[], depth: number): string[] => {
  const indent = '  '.repeat(depth);
  const named = Object.entries(Object.groupBy(routes, ({ path }) => path[depth] ?? ''));
  return named.flatMap(([name, called = []]) => {
    const [first] = called;
    const isMethod = first?.path.length === depth + 1;
    return isMethod
      ? [
          ...docComment(indent, first.words),
          `${indent}${quote(name)}: Routes[${quote(first.operation)}]['method'];`,
        ]
      : [
          `${indent}/** The operations of \`api.${first?.path.slice(0, depth + 1).join('.')}\`. */`,
          `${indent}${quote(name)}: {`,
          ...resourceLines(called, depth + 1),
          `${indent}};`,
        ];
  });
};

/**
 * `client.ts`: the contract the browser downloads, and its types. Each route's are read from its own file:
 * read from the application, the type check would grow with the square of the project.
 */
const clientModule = (contract: string, routes: readonly CalledRoute[]): string => {
  const imports = routes.flatMap(({ file }, index) =>
    file ? [`import type route_${index} from ${relativeModule(file)};`] : [],
  );
  const typed = routes.map(({ operation, path, file }, index) => {
    const declared = file ? `typeof route_${index}` : `AddedRoutes[${quote(operation)}]`;
    const place = path.map((name) => `[${quote(name)}]`).join('');
    return `  ${quote(operation)}: ClientRoute<${declared}, Groups${place}>;`;
  });
  const groups = Object.entries(Object.groupBy(routes, ({ path: [group = ''] }) => group));
  const source = [
    "import { createApiClient, type AddedRoutes, type ClientOptions, type ClientRoute } from '@arbol-ai/nube/client';",
    ...imports,
    `const contract=${contract} as const;`,
    "type Groups=(typeof contract)['groups'];",
    'interface Routes {',
    ...typed,
    '}',
    ...groups.flatMap(([group, called = []]) => [
      `/** The operations of \`api.${group}\`. */`,
      `interface ${groupType(group)} {`,
      '  /** What the key of each of its queries starts with, for `queryClient.invalidateQueries`. */',
      `  queryKey: readonly [${quote(group)}];`,
      ...resourceLines(called, 1),
      '}',
    ]),
    'export interface Api {',
    ...groups.flatMap(([group]) => [
      `  /** The operations of \`api.${group}\`. */`,
      `  ${quote(group)}: ${groupType(group)};`,
    ]),
    '}',
    'export const createClient=(options:ClientOptions)=>createApiClient<Api>(contract,options);',
    '/** What an operation takes, by its name: `Input<"createNote">`. */',
    "export type Input<N extends keyof Routes>=Routes[N]['input'];",
    '/** What an operation answers: `Output<"listNotes">["data"][number]` is one note of the list. */',
    "export type Output<N extends keyof Routes>=Routes[N]['output'];",
    '',
  ];
  return source.join('\n');
};

/** Writes the page of each operation, by its path, and removes those of the operations that are gone. */
const writePages = (root: string, pages: Readonly<Record<string, string>>): void => {
  const directory = join(root, '.nube/operations');
  if (existsSync(directory) && lstatSync(directory).isSymbolicLink()) {
    throw new TypeError('Invalid operations directory.');
  }
  mkdirSync(directory, { recursive: true });
  for (const [path, content] of Object.entries(pages)) {
    emit(root, path.slice(1), content);
  }
  for (const name of readdirSync(directory)) {
    if (!Object.hasOwn(pages, `/operations/${name}`)) {
      rmSync(join(directory, name), { recursive: true, force: true });
    }
  }
};

/** The routes of the web client by name, and by resource below their group. */
type Resource = Record<string, unknown>;
/** The resource at a path of the client, made on the way. */
const resourceAt = (groups: Resource, path: readonly string[]): Resource => {
  let resource = groups;
  for (const name of path) {
    resource = (resource[name] ??= {}) as Resource;
  }
  return resource;
};

/** What follows from the application of a project. */
export interface GeneratedContract extends LoadedProject {
  /** The modules a page imports, `client.ts` and `errors.ts`, as `PreparedProject.generated` has the Worker's. */
  generated: ReadonlyMap<string, string>;
}

/**
 * Writes what follows from the application of a project, and answers what it evaluated. The emitted modules
 * contain only public contract data and type-only imports of the Worker.
 */
export const generateContract = async (prepared: PreparedProject): Promise<GeneratedContract> => {
  const { directory: root, basePath: base, mode, webApp: web } = prepared;
  const loaded = await loadProject(prepared);
  const { app } = loaded;
  const generated = new Map<string, string>();
  const emitModule = (name: string, content: string) => {
    emit(root, name, content);
    generated.set(normalizePath(join(root, '.nube', name)), content);
  };
  emit(root, 'names.d.ts', namesModule(mode, app.operations));
  const document = createOpenApi(base ? { ...app, origin: `${app.origin}${base}` } : app);
  emit(root, 'openapi.json', `${JSON.stringify(document, null, 2)}\n`);
  // Every route, published or not: the project's own reference, which the Worker never serves.
  writePages(
    root,
    operationDocs(app, base, (operation) => operation.http !== undefined),
  );
  if (!web) {
    return { ...loaded, generated };
  }
  const files = new Map(prepared.operations.map(({ route, file }) => [route, file]));
  const routes: CalledRoute[] = [];
  const groups: Resource = {};
  const definitions = answeredErrors(app.errors, app.operations);
  const problems = Object.fromEntries(
    definitions.map((definition) => [
      definition.code,
      {
        type: problemType(app, definition.code),
        status: definition.status,
        retryable: definition.retryable ?? false,
      },
    ]),
  );
  for (const [name, op] of Object.entries(app.operations)) {
    const path = clientPath(app, name, op);
    if (!op.http || !path) {
      continue;
    }
    const resource = resourceAt(groups, path.slice(0, -1));
    const method = path.at(-1) ?? '';
    // Only a group has a queryKey, and only its own names meet it.
    if (path[1] === 'queryKey' || Object.hasOwn(resource, method)) {
      const text = `Operation "${name}": the web client already has api.${path.join('.')}. Give this operation an operationId of its own.`;
      throw located(new TypeError(text), prepared);
    }
    const file = files.get(`${op.http.method} ${op.http.path}`);
    const source = file && `{@link route_${routes.length} | ${file}}`;
    const words = routeWords(op, { base, definitions, source });
    routes.push({ operation: name, path, file, words });
    resource[method] = {
      name,
      ...op.http,
      input: inputRules(wireInput(op.input)),
      errors: op.errors ?? [],
      invalidates: op.invalidates ?? [],
      effect: op.effect,
      permissions: operationScopes(op),
      scopeMatch: op.scopeMatch ?? 'any',
    };
  }
  for (const [name, { invalidates = [] }] of Object.entries(app.operations)) {
    const unknown = invalidates.find((group) => !Object.hasOwn(groups, group));
    if (unknown) {
      const known = Object.keys(groups).join(', ');
      const text = `Operation "${name}": invalidates names a group of the client, and ${unknown} is none: ${known}.`;
      throw located(new TypeError(text), prepared);
    }
  }
  emitModule('client.ts', clientModule(JSON.stringify({ groups, problems, base }), routes));
  return { ...loaded, generated };
};
