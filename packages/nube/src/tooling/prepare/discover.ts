/**
 * What preparing a project does whatever the modules it generates: reads the files of each convention into
 * the code that binds them, and writes `.nube/`. Discovery parses application modules and never runs them.
 */
import { existsSync, lstatSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';

import type { ProjectOptions } from '.';
import { formerName, routeName, toolName } from '../../core/http/names';
import type { HttpMethod } from '../../core/http/names';
import { createHttpRouteResolver, operationPathParameters } from '../../core/http/paths';
import { isKebabCase, isRecord, refuse } from '../../core/internal/checks';
import { checkPlainPaths } from '../../project/plain-routes';
import type { RouteNeighbors } from '../../project/plain-routes';
import { exportBinding, exportedClass, plainPath, routePath, routeShape } from './files';
import type { ProjectFile } from './files';
import { declarationExports, declaresOperation, reexportedModule } from './source';

/** A module specifier without the TypeScript extension of its file: `lib/notes.ts` is `lib/notes`. */
const withoutExtension = (specifier: string): string => specifier.replace(/\.tsx?$/v, '');

/** The specifier, quoted, by which a module of `folder` imports `file`. */
export const quotedSource = (folder: string, file: string): string =>
  JSON.stringify(withoutExtension(relative(folder, file).split(sep).join('/')));

/** The modules a generated one imports, each under a stable identifier. */
export class Imports {
  readonly lines: string[] = [];
  readonly #output: string;

  constructor(output: string) {
    this.#output = output;
  }

  /** Imports `file`'s default export as `identifier`, or the clause given. */
  add(identifier: string, file: string): string {
    this.lines.push(`import ${identifier} from ${quotedSource(this.#output, file)};`);
    return identifier;
  }
}

/** The one module of a convention (`errors`, `app/root`, …), in any of its extensions, if any. */
export const rootModule = (root: string, name: string): string | undefined => {
  const found = ['ts', 'mts', 'js', 'mjs']
    .map((extension) => `${name}.${extension}`)
    .filter((file) => existsSync(join(root, file)));
  refuse(found.length > 1, `Keep at most one ${name} module: ${found.join(' or ')}.`);
  const [module] = found;
  refuse(module && lstatSync(join(root, module)).isSymbolicLink(), `The ${name} module cannot be a symlink.`);
  return module;
};

/** The HTTP methods a route file's suffix names: `index.get.ts` answers GET. */
const FILE_METHODS: readonly HttpMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

/** The method a route file's name ends in, and the name before it: `index.get` is GET and `index`. */
const fileMethod = (root: string, { name, file }: ProjectFile): { method: HttpMethod; stem: string } => {
  const method = FILE_METHODS.find((candidate) => name.endsWith(`.${candidate.toLowerCase()}`));
  if (!method) {
    throw new TypeError(
      `Name a route file by its method, such as routes/v1/tasks/index.get.ts: ${relative(root, file)}`,
    );
  }
  return { method, stem: name.slice(0, -(method.length + 1)) };
};

/** Refuses a second file that answers an address: `{taskId}` and `{id}` match the same paths. */
const claimAddress = (
  owners: Map<string, string>,
  { method, path, file }: { method: HttpMethod; path: string; file: string },
): void => {
  const address = `${method} ${routeShape(path)}`;
  refuse(
    owners.has(address),
    `Multiple route files claim ${method} ${path}: ${owners.get(address)} and ${file}.`,
  );
  owners.set(address, file);
};

/**
 * The route a file says it became, when all it does is export that route again, or undefined. It must be a
 * route file: anything else would hide the contract from discovery.
 */
const findSuccessor = (
  root: string,
  file: string,
  files: readonly ProjectFile[],
): { method: HttpMethod; path: string; file: string } | undefined => {
  const source = reexportedModule(root, file);
  if (source === undefined) {
    return undefined;
  }
  const target = resolve(dirname(file), withoutExtension(source));
  const successor = files.find((route) => withoutExtension(route.file) === target);
  if (!successor || reexportedModule(root, successor.file) !== undefined) {
    throw new TypeError(
      `${relative(root, file)} exports ${source}, which declares no route. A route that moved exports the one it became, as in export { default } from './lookup.get'.`,
    );
  }
  const { method, stem } = fileMethod(root, successor);
  return { method, path: routePath(stem), file: successor.file };
};

/** The file an operation is declared in, by its name and the route it answers. */
export interface OperationSource {
  /** The operation's name, as a refusal of the application says it. */
  operation: string;
  /** Its method and path, `GET /v1/notes/{noteId}`; none for a tool only MCP serves. */
  route?: string;
  /** The file, from the project's root. */
  file: string;
}
/** An operation's declaration: the call that binds it, where it is, and whether MCP serves it. */
export interface BoundOperation {
  module: string;
  source: OperationSource;
  mcp: boolean;
}

/**
 * The routes of `routes/`: `routes/v1/tasks/$taskId.get.ts` answers `GET /v1/tasks/{taskId}`. A file that
 * only exports another route is the address that one had before.
 */
export const discoverRoutes = (
  root: string,
  files: readonly ProjectFile[],
  imports: Imports,
  folders: readonly { prefix: string; id: string }[],
): BoundOperation[] => {
  const owners = new Map<string, string>();
  const routes = files.map(({ name, file }, index) => {
    const shown = relative(root, file);
    const { method, stem } = fileMethod(root, { name, file });
    const path = routePath(stem);
    // The template rules the Worker applies when it starts, such as safe parameter names, applied now.
    try {
      operationPathParameters(path);
    } catch (error) {
      throw new TypeError(`${shown}: ${error instanceof Error ? error.message : String(error)}`, {
        cause: error,
      });
    }
    claimAddress(owners, { method, path, file: shown });
    const became = findSuccessor(root, file, files);
    const { mcp, operationId } = declarationExports(root, became?.file ?? file, 'defineHandler');
    const ownName = routeName(became?.method ?? method, became?.path ?? path);
    const operation = operationId ?? ownName;
    const middleware = folders.filter((folder) => name.startsWith(folder.prefix)).map((folder) => folder.id);
    const address = objectLiteral([
      `method: ${JSON.stringify(method)}`,
      `path: ${JSON.stringify(path)}`,
      `name: ${JSON.stringify(ownName)}`,
      ...(middleware.length > 0 ? [`middleware: [${middleware.join(', ')}]`] : []),
      ...(became
        ? [`became: { method: ${JSON.stringify(became.method)}, path: ${JSON.stringify(became.path)} }`]
        : []),
    ]);
    return {
      module: `bindRoute(base, ${imports.add(`route_${index}`, file)}, ${address})`,
      source: {
        operation: became ? formerName(operation, method) : operation,
        route: `${method} ${path}`,
        file: shown,
      },
      mcp,
      http: { method, path },
      file: shown,
    };
  });
  // The router the Worker starts with refuses two templates that match one path, and here it can name their files.
  createHttpRouteResolver(routes);
  return routes;
};

/** The tools only MCP serves: each a top-level module of `mcp/tools/`, named by its file. */
export const discoverTools = (
  root: string,
  files: readonly ProjectFile[],
  imports: Imports,
): BoundOperation[] =>
  files.map(({ name, file }, index) => {
    const tool = name.replace(/^tools\//v, '');
    refuse(
      tool === name || !isKebabCase(tool),
      `MCP modules are kebab-case tools directly in mcp/tools/, such as mcp/tools/summarize-tasks.ts: ${relative(root, file)}`,
    );
    const { mcp } = declarationExports(root, file, 'defineTool');
    return {
      module: `bindTool(base, ${imports.add(`tool_${index}`, file)}, ${JSON.stringify(tool)})`,
      source: { operation: toolName(tool), file: relative(root, file) },
      mcp,
    };
  });

/**
 * The plain routes of `routes/`, outside a version. An API route left out of its version is refused here,
 * before it could answer without a token.
 */
export const discoverPlainRoutes = (
  root: string,
  files: readonly ProjectFile[],
  imports: Imports,
  served: RouteNeighbors<unknown>,
) => {
  const owners = new Map<string, string>();
  const routes = files.map(({ name, file }, index) => {
    const { method, stem } = fileMethod(root, { name, file });
    refuse(
      declaresOperation(root, file),
      `${relative(root, file)} declares an API route outside a version: move it below routes/v1/. A route outside one is a function of the request, such as webhook({ … }).`,
    );
    const path = plainPath(stem);
    claimAddress(owners, { method, path, file: relative(root, file) });
    return { path, answer: `${method}: ${imports.add(`plain_route_${index}`, file)}` };
  });
  const byPath = Object.groupBy(routes, ({ path }) => path);
  // The generated Worker answers the API, its own paths and, when it mounts mcp(), MCP at /mcp. The OAuth
  // resources of a token policy are code, which the Worker checks when it starts.
  checkPlainPaths(Object.keys(byPath), {}, served);
  const entries = Object.entries(byPath).map(
    ([path, answers = []]) =>
      `${JSON.stringify(path)}: ${objectLiteral(answers.map(({ answer }) => answer))}`,
  );
  return { paths: Object.keys(byPath), entries };
};

/** A generated object literal of these entries, `{ a: b }`, or `{}` without any. */
export const objectLiteral = (entries: readonly string[]): string =>
  entries.length > 0 ? `{ ${entries.join(', ')} }` : '{}';

/** The queue consumers or email recipients a folder declares, each a top-level module named after its key. */
export const discoverEvents = (kind: 'queues' | 'email', files: readonly ProjectFile[], imports: Imports) => {
  const keys = new Set<string>();
  return files.map(({ name, file }, index) => {
    refuse(name.includes('/') || keys.has(name), `${kind} modules require distinct top-level names: ${name}`);
    keys.add(name);
    const identifier = `${kind === 'queues' ? 'queue' : 'email'}_${index}`;
    return `${JSON.stringify(name)}: ${imports.add(identifier, file)}`;
  });
};

/**
 * Each binding to one of the Worker's own Durable Object classes, in every mode, as the namespace of that
 * class. Cloudflare's inference sees the Worker only by its name there, and types the namespace without it.
 */
export const durableObjectBindings = (
  { application, env }: ProjectOptions,
  files: readonly ProjectFile[],
  output: string,
): string[] => {
  const classes = new Map<unknown, string>(
    files.map(({ name, file }) => [exportedClass(name), quotedSource(output, file)]),
  );
  return Object.entries(env.production).flatMap(([key, binding]) => {
    const isOwn =
      isRecord(binding) &&
      binding.type === 'durable-object' &&
      binding.worker === application.name &&
      Object.hasOwn(env.development, key);
    const source = isOwn ? classes.get(binding.exportName) : undefined;
    return source ? [`  ${JSON.stringify(key)}: DurableObjectNamespace<import(${source}).default>;`] : [];
  });
};

/** Each Workflow's binding, typed by what its `run` takes: `create({ params })` checks it. */
export const workflowBindings = (files: readonly ProjectFile[], output: string): string[] =>
  files.map(({ name, file }) => {
    const params = `Parameters<InstanceType<typeof import(${quotedSource(output, file)}).default>['run']>[0]['payload']`;
    return `  ${exportBinding(name)}: Workflow<${params}>;`;
  });

/** The binding each queue module's file gives, typed by the messages its consumer takes: `send` checks them. */
export const queueBindings = (
  bound: Readonly<Record<string, string>>,
  files: readonly ProjectFile[],
  output: string,
): string[] =>
  Object.entries(bound).flatMap(([key, name]) => {
    const module = files.find((file) => file.name === name);
    const batch = module && `Parameters<typeof import(${quotedSource(output, module.file)}).default>[0]`;
    return batch ? [`  ${key}: Queue<${batch}['messages'][number]['body']>;`] : [];
  });

/** The folders of classes: what a refusal calls one of each, and the identifier the generated Worker gives it. */
const CLASS_KINDS = [
  { folder: 'workflows', what: 'Workflow', identifier: 'workflow' },
  { folder: 'durable-objects', what: 'Durable Object', identifier: 'durable_object' },
  { folder: 'entrypoints', what: 'Entrypoint', identifier: 'entrypoint' },
] as const;

/**
 * The classes `workflows/`, `durable-objects/` and `entrypoints/` declare, each a module's default export
 * exported under the PascalCase of its file: `entrypoints/lookup-directory.ts` exports `LookupDirectory`.
 * With `completes`, `this.env` gets the bindings that the Worker takes from its own exports.
 */
export const discoverClasses = (
  files: Readonly<Record<(typeof CLASS_KINDS)[number]['folder'], readonly ProjectFile[]>>,
  imports: Imports,
  completes: boolean,
): string[] => {
  const classes = new Set(['NubeTasks']);
  return CLASS_KINDS.flatMap(({ folder, what, identifier }) =>
    files[folder].map(({ name, file }, index) => {
      refuse(!isKebabCase(name), `${what} filenames must be top-level kebab-case names: ${name}`);
      const className = exportedClass(name);
      refuse(classes.has(className), `Duplicate Worker export: ${className}`);
      classes.add(className);
      const imported = imports.add(`${identifier}_${index}`, file);
      const completed = completes ? `worker.complete(${imported})` : imported;
      const workflow = `worker.workflow(${JSON.stringify(name)}, ${imported})`;
      return `export const ${className} = ${folder === 'workflows' ? workflow : completed};`;
    }),
  );
};

/** Refuses a destination that is no ordinary file, or that a link in its folder would write elsewhere. */
const checkDestination = (output: string, name: string): void => {
  const target = join(output, name);
  for (let parent = dirname(target); parent !== output; parent = dirname(parent)) {
    if (parent === dirname(parent) || (existsSync(parent) && lstatSync(parent).isSymbolicLink())) {
      throw new TypeError(`Invalid generated directory ${parent}`);
    }
  }
  refuse(
    existsSync(target) && !lstatSync(target).isFile(),
    `Generated files must be ordinary files: ${name}`,
  );
};

/** Writes one generated module, whole or not at all, and says whether its text changed. */
const writeModule = (target: string, source: string): boolean => {
  if (existsSync(target) && readFileSync(target, 'utf-8') === source) {
    return false;
  }
  mkdirSync(dirname(target), { recursive: true });
  const temporary = `${target}.${process.pid}.tmp`;
  writeFileSync(temporary, source, { flag: 'wx' });
  renameSync(temporary, target);
  return true;
};

/**
 * Writes the generated modules, replacing only those whose text changed, and removes the `mcp.ts` of a
 * project whose `mcp/` has no Markdown any more. Every destination is checked before any is replaced, so a
 * refusal keeps the previous output.
 */
export const writeGenerated = (output: string, generated: Readonly<Record<string, string>>): boolean => {
  const markdown = join(output, 'mcp.ts');
  const isStale = !('mcp.ts' in generated) && existsSync(markdown);
  for (const name of [...Object.keys(generated), 'mcp.ts']) {
    checkDestination(output, name);
  }
  mkdirSync(output, { recursive: true });
  const written = Object.entries(generated).filter(([name, source]) =>
    writeModule(join(output, name), source),
  );
  if (isStale) {
    rmSync(markdown);
  }
  return isStale || written.length > 0;
};
