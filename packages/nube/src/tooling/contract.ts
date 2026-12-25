/**
 * Loads the application a project declares and writes what follows from it into `.nube/`: the OpenAPI document, the
 * page of each operation, the browser's contract and the messages of its errors.
 */
import { existsSync, readFileSync, writeFileSync, lstatSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

import { normalizePath, runnerImport } from 'vite';

import type { AppManifest, OperationShape } from '../core/application/manifest';
import { operationScopes } from '../core/application/manifest';
import { createOpenApi } from '../core/documents/openapi';
import { operationDocs } from '../core/documents/operation-docs';
import { clientMethod } from '../core/http/names';
import { translations, problemType } from '../core/http/problems';
import { isRecord } from '../core/internal/checks';
import { wireInput } from '../core/schemas/input';
import { workersStandIn } from './create';
import type { PreparedProject } from './prepare';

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
/** What loading a project answers. */
type ResolvedProject = { app: Application };
/** What loading an application needs of its preparation. */
type LoadedFrom = Pick<PreparedProject, 'directory' | 'operations'>;

/** Whether a stack's line is code of the project itself: neither a package nor what `.nube/` holds. */
const isProjectFrame = (root: string, line: string): boolean =>
  /^\s+at /.test(line) &&
  line.includes(`${normalizePath(root)}/`) &&
  !/\/(?:node_modules|\.nube)\//.test(line);

/**
 * A refusal, or an exception of the project's own code, as the person who wrote it needs it: the file it comes from
 * first, and only the project's lines of its stack. NUBE_DEBUG=1 keeps the original as its cause.
 */
const located = (error: unknown, { directory, operations }: LoadedFrom): unknown => {
  if (!(error instanceof Error)) {
    return error;
  }
  const root = normalizePath(directory);
  const frames = (error.stack ?? '').split('\n').filter((line) => isProjectFrame(root, line));
  const named = /^Operation "([^"]+)"/.exec(error.message)?.[1];
  const [, thrownIn] = frames[0]?.split(`${root}/`) ?? [];
  const file =
    operations.find(({ operation }) => operation === named)?.file ?? thrownIn?.replace(/:\d+:\d+\)?$/, '');
  const text = error.message.replaceAll(`${root}/`, '');
  const message = file && !text.includes(file) ? `${file}: ${text}` : text;
  // An error's cause is printed whole, with the frames this leaves out.
  const refusal = new TypeError(message, process.env.NUBE_DEBUG ? { cause: error } : {});
  refusal.stack = [`${error.name}: ${message}`, ...frames].join('\n');
  return refusal;
};

/** Evaluates the application `.nube/app.ts` composes, in Node, with the project's own modules. */
export const loadProject = async (prepared: LoadedFrom): Promise<ResolvedProject> => {
  const { directory: root } = prepared;
  const options = {
    root,
    configFile: false as const,
    logLevel: 'silent' as const,
    resolve: {
      alias: { 'cloudflare:workers': workersStandIn() },
    },
  };
  try {
    const { module } = await runnerImport<ResolvedProject>(join(root, '.nube/app.ts'), options);
    return module;
  } catch (error) {
    throw located(error, prepared);
  }
};

/** The keywords that explain a schema to people and agents, which no rule of a form reads. */
const PROSE: ReadonlySet<string> = new Set(['description', 'examples', 'title', '$comment']);
/** The keywords whose value names schemas by key, so a field called `title` is never taken for the keyword. */
const NAMED: ReadonlySet<string> = new Set(['properties', 'patternProperties', '$defs']);

/** An input's rules without the words about them: the browser downloads every input of the API with its first page. */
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
          : [keyword, inputRules(value)]
      )
  );
};

/** The emitted modules contain only public contract data and type-only imports of the Worker. */
export const generateContract = async (prepared: PreparedProject): Promise<void> => {
  const { directory: root, basePath: base, webApp: web } = prepared;
  const { app } = await loadProject(prepared);
  const document = createOpenApi(base ? { ...app, origin: `${app.origin}${base}` } : app);
  emit(root, 'openapi.json', `${JSON.stringify(document, null, 2)}\n`);
  // Every route, published or not: the project's own reference, which the Worker never serves.
  const docs = operationDocs(app, base, (operation) => operation.http !== undefined);
  const directory = join(root, '.nube/operations');
  if (existsSync(directory) && lstatSync(directory).isSymbolicLink()) {
    throw new TypeError('Invalid operations directory.');
  }
  mkdirSync(directory, { recursive: true });
  for (const [path, content] of Object.entries(docs)) {
    emit(root, path.slice(1), content);
  }
  const messages = Object.fromEntries(
    Object.values(app.errors.definitions).map((definition) => [definition.code, translations(definition)])
  );
  emit(root, 'errors.ts', `export const messages = ${JSON.stringify(messages)} as const;\n`);
  if (!web) {
    return;
  }
  const groups: Record<string, Record<string, unknown>> = {};
  const definitions = Object.values(app.errors.definitions);
  const problems = Object.fromEntries(
    definitions.map((definition) => [
      definition.code,
      {
        type: problemType(app, definition.code),
        status: definition.status,
        retryable: definition.retryable ?? false,
        title: definition.message,
      },
    ])
  );
  for (const [name, op] of Object.entries(app.operations)) {
    if (!op.http) {
      continue;
    }
    const { group, method } = clientMethod(name, op.http.path);
    const resource = groups[group] ?? {};
    groups[group] = resource;
    if (method === 'queryKey' || Object.hasOwn(resource, method)) {
      const text = `Operation "${name}": the web client already has api.${group}.${method}. Give this operation an operationId of its own.`;
      throw located(new TypeError(text), prepared);
    }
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
  const source = [
    "import { clientFor, type ClientInput, type ClientOptions, type OperationName, type OperationOutput } from '@arbol-ai/nube/client';",
    "import type { app } from './app';",
    `const contract=${JSON.stringify({ groups, problems, base })} as const;`,
    'export const createClient=(options:ClientOptions)=>clientFor<typeof app>()(contract,options);',
    'export type Api=ReturnType<typeof createClient>;',
    '/** What an operation takes, by its name: `Input<"createNote">`. */',
    'export type Input<N extends OperationName<typeof app>>=ClientInput<typeof app,typeof contract,N>;',
    '/** What an operation answers: `Output<"listNotes">["data"][number]` is one note of the list. */',
    'export type Output<N extends OperationName<typeof app>>=OperationOutput<typeof app,N>;',
    '',
  ];
  emit(root, 'client.ts', source.join('\n'));
};
