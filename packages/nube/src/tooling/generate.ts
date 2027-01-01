/**
 * `nube gen`: a new file for a route, a tool or a piece of Cloudflare's platform, which runs as it is and is
 * there to fill in. It never overwrites a file: a resource that has its module of `lib/` gets more at its
 * end.
 */
import { existsSync, lstatSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

import { clientMethod, resourceMethod, routeName, snakeCase } from '../core/http/names';
import type { HttpMethod } from '../core/http/names';
import { operationPathParameters } from '../core/http/paths';
import { isKebabCase } from '../core/internal/checks';
import { extendModule, PRINT_WIDTH } from './module-text';
import {
  checkProjectFolder,
  checkSchedule,
  exportBinding,
  exportedClass,
  isVersioned,
  projectFiles,
  routePath,
  routeShape,
} from './prepare/files';
import { isUnderMember, sketchRoute } from './route-sketch';
import type { RouteSketch } from './route-sketch';

/** The methods a route file may answer, by the suffix its name takes. */
const METHODS = ['get', 'post', 'put', 'patch', 'delete'] as const;
/** An MCP tool name a route declares: lowercase words joined by single underscores. */
const TOOL_NAME = /^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/v;
/** The base path a project serves its API below unless its configuration moves it. */
const API_BASE_PATH = '/api';

/** A one-sentence JSDoc comment: on one line when it fits, otherwise wrapped at the formatter's width. */
const jsDoc = (sentence: string): string[] => {
  const line = `/** ${sentence} */`;
  if (line.length <= PRINT_WIDTH) {
    return [line];
  }
  const lines: string[] = [];
  let current = ' *';
  for (const word of sentence.split(' ')) {
    // A word no line could hold, such as a long path, stays beside the word before it.
    const fitsAlone = ` * ${word}`.length <= PRINT_WIDTH;
    if (current !== ' *' && fitsAlone && `${current} ${word}`.length > PRINT_WIDTH) {
      lines.push(current);
      current = ' *';
    }
    current = `${current} ${word}`;
  }
  return ['/**', ...lines, current, ' */'];
};

/** A contract field whose value is text, as the formatter writes it: a long text on a line of its own. */
const textField = (indent: string, name: string, text: string): string[] => {
  const line = `${indent}${name}: '${text}',`;
  if (line.length <= PRINT_WIDTH) {
    return [line];
  }
  return [`${indent}${name}:`, `${indent}  '${text}',`];
};

/**
 * A route's path as file segments: `/v1/tasks/{taskId}`, `/v1/tasks/:taskId` and `v1/tasks/[taskId]` are
 * `v1`, `tasks` and `[taskId]`. A leading `/api` is the base path, not the route's.
 */
const routeSegments = (path: string): string[] => {
  const segments = path
    .replace(/^\/?api(?=\/v[1-9])/v, '')
    .split('/')
    .filter(Boolean)
    .map((segment) => {
      const parameter =
        /^(?:\{([a-zA-Z][a-zA-Z0-9_]*)\}|[:$]([a-zA-Z][a-zA-Z0-9_]*)|\[([a-zA-Z][a-zA-Z0-9_]*)\])$/v.exec(
          segment,
        );
      if (parameter) {
        return `$${parameter[1] ?? parameter[2] ?? parameter[3]}`;
      }
      if (!/^[a-zA-Z0-9_\-]+$/v.test(segment)) {
        throw new TypeError(
          `Use letters, digits, _ and - in a fixed segment, and {name} for a parameter: ${segment}`,
        );
      }
      return segment;
    });
  if (!/^v[1-9][0-9]*$/v.test(segments[0] ?? '') || segments.length < 2) {
    throw new TypeError(
      `An API route lives below its version, such as /v1/tasks: ${path}. For a webhook or another caller without a token of yours, write routes/hooks/lab-results.post.ts yourself, as docs/guides/webhooks.md shows.`,
    );
  }
  return segments;
};

/**
 * Writes a new file of the project, refusing an existing one, a path that leads outside the project and a
 * folder on the way that is a symlink.
 */
const writeModule = (root: string, path: string, text: string): string => {
  const target = resolve(root, path);
  if (relative(root, target).startsWith('..')) {
    throw new TypeError(`${path} is outside the project.`);
  }
  checkProjectFolder(root, dirname(target));
  if (existsSync(target) || lstatSync(target, { throwIfNoEntry: false })) {
    throw new TypeError(`${path} exists; edit it instead.`);
  }
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, text, { flag: 'wx' });
  return target;
};

/** Writes what a route calls in `lib/`: a new module, or one that is there with more at its end. */
const writeLibrary = (root: string, library: RouteSketch['library']): void => {
  for (const { path, text, isNew } of library) {
    if (isNew) {
      writeModule(root, path, text);
    } else {
      writeFileSync(join(root, path), text);
    }
  }
};

/** Where one route's contract is served: always over HTTP, and to agents and the web app when they apply. */
interface RouteSurfaces {
  /** Its method and public path, `GET /api/v1/notes/{noteId}`. */
  http: string;
  /** The MCP tool it also is, `get_note`. */
  mcp?: string;
  /** How the web app calls it, `api.notes.get({ noteId })`. */
  client?: string;
}

/** Whether the project names its routes by resource, as `nube prepare` last read its `nube.config.ts`. */
const hasResourceNames = (root: string): boolean => {
  const configuration = join(root, '.nube/config.ts');
  return existsSync(configuration) && readFileSync(configuration, 'utf-8').includes('"resourceNames":true');
};

/** The call the generated client gives a route. */
const clientCall = (
  { method, path }: { method: HttpMethod; path: string },
  parameters: readonly string[],
  byResource: boolean,
): string => {
  const name = routeName(method, path);
  const flat = clientMethod(name, path);
  const names = byResource ? resourceMethod(name, { method, path }, false) : [flat.group, flat.method];
  const input = parameters.length > 0 ? `{ ${parameters.join(', ')} }` : '{}';
  // A path that starts with a parameter has a group no dot can name.
  const place = names.map((one) => (/^\w+$/v.test(one) ? `.${one}` : `['${one}']`)).join('');
  return `api${place}(${input})`;
};

/** Refuses a method and path a route file already answers. */
const checkUnclaimed = (root: string, method: string, path: string): void => {
  const claim = projectFiles(root, 'routes', 'development')
    .filter(({ name }) => isVersioned(name) && name.endsWith(`.${method}`))
    .find(({ name }) => routeShape(routePath(name.slice(0, -method.length - 1))) === routeShape(path));
  if (claim) {
    throw new TypeError(`${relative(root, claim.file)} already answers ${method.toUpperCase()} ${path}.`);
  }
};

/**
 * Writes a route, `routes/<path>/index.<method>.ts` for a collection or `routes/<path>.<method>.ts` for one
 * member, and what it calls in `lib/`: the schemas of its resource and the function that does the work. It is
 * a tool too when `mcp` is true, with the operation's name, or names it.
 */
export const generateRoute = (directory: string, method: string, path: string, mcp?: string | boolean) => {
  const root = resolve(directory);
  const verb = method.toLowerCase();
  if (!METHODS.some((known) => known === verb)) {
    throw new TypeError(`Choose a route method: ${METHODS.join(', ')}.`);
  }
  if (typeof mcp === 'string' && !TOOL_NAME.test(mcp)) {
    throw new TypeError(`Name an MCP tool in snake_case, such as get_task: ${mcp}`);
  }
  const segments = routeSegments(path);
  const servedPath = routePath(segments.join('/'));
  // The template rules the Worker applies when it starts, such as safe parameter names.
  const parameters = operationPathParameters(servedPath);
  checkUnclaimed(root, verb, servedPath);
  const folder = join('routes', ...segments);
  const isFolder =
    existsSync(join(root, folder)) || !(segments.at(-1)?.startsWith('$') || isUnderMember(segments));
  const call = `${verb.toUpperCase()} ${API_BASE_PATH}${servedPath}`;
  const httpMethod = verb.toUpperCase() as HttpMethod;
  const tool = mcp === true ? snakeCase(routeName(httpMethod, servedPath)) : mcp;
  const exposure = tool ? `${call}, also the MCP tool ${tool}` : call;
  const { lines, imports, library, calls } = sketchRoute(root, segments, verb, call);
  for (const { path: module } of library) {
    checkProjectFolder(root, join(root, module));
  }
  const text = extendModule(
    '',
    [{ from: '@arbol-ai/nube', names: ['defineHandler'] }, ...imports],
    [
      ...jsDoc(`${exposure}: what it answers, in a few words.`),
      'export default defineHandler({',
      ...textField('  ', 'description', `Write one sentence that tells callers what ${call} does.`),
      ...(mcp ? [`  mcp: ${mcp === true ? 'true' : `'${mcp}'`},`] : []),
      ...lines,
      '});',
    ],
  );
  const file = writeModule(root, isFolder ? join(folder, `index.${verb}.ts`) : `${folder}.${verb}.ts`, text);
  writeLibrary(root, library);
  const serves: RouteSurfaces = {
    http: call,
    ...(tool ? { mcp: tool } : {}),
    ...(existsSync(join(root, 'index.html'))
      ? {
          client: clientCall({ method: httpMethod, path: servedPath }, parameters, hasResourceNames(root)),
        }
      : {}),
  };
  return {
    file,
    library: library.map(({ path: module, names, isNew }) => ({ file: join(root, module), names, isNew })),
    ...(calls ? { calls } : {}),
    method: httpMethod,
    path: servedPath,
    serves,
  };
};

/** Writes `mcp/tools/<name>.ts`, an MCP tool only agents call, named `<name>` in snake_case. */
export const generateTool = (directory: string, name: string) => {
  if (!isKebabCase(name)) {
    throw new TypeError(`Name a tool file in kebab-case, such as summarize-tasks: ${name}`);
  }
  const tool = name.replaceAll('-', '_');
  const text = [
    "import { defineTool, t } from '@arbol-ai/nube';",
    '',
    ...jsDoc(`The MCP tool ${tool}, which no HTTP route serves: what it answers, in a few words.`),
    'export default defineTool({',
    ...textField('  ', 'description', `Write one sentence that tells agents what ${tool} does.`),
    "  effect: 'read',",
    "  input: { text: t.String({ description: 'Text to process.', maxLength: 1000 }) },",
    "  output: { text: t.String({ description: 'Processed text.', maxLength: 1000 }) },",
    '  handler({ input }) {',
    '    return input;',
    '  },',
    '});',
    '',
  ].join('\n');
  const file = writeModule(resolve(directory), join('mcp', 'tools', `${name}.ts`), text);
  return { file, tool };
};

/** The values one piece's file is written from. */
interface PieceNames {
  /** The file's name in kebab-case, `process-lab-request`; an address for an email handler. */
  name: string;
  /** The same name for a constant, `processLabRequest`. */
  camel: string;
  /** And for a class, `ProcessLabRequest`. */
  pascal: string;
  /** The binding `env` holds for it, `PROCESS_LAB_REQUEST`. */
  binding: string;
  /** The schedule a cron runs on. */
  schedule: string;
}

/** A piece of Cloudflare's platform `nube gen` writes: one file, and what using it takes. */
interface Piece {
  folder: string;
  text: (names: PieceNames) => string[];
  /** What Nube set up from the file, and how to run it, for the person who asked for it. */
  next: (names: PieceNames) => string[];
}

/** Where `vp dev` shows and runs what no request starts. */
const EXPLORER = 'the Local Explorer vp dev prints';

/** Each piece by the name the command takes. */
const PIECES = {
  cron: {
    folder: 'crons',
    text: ({ name, camel, schedule }) => [
      '/** When it runs, in UTC. */',
      `export const cron = '${schedule}';`,
      '',
      ...jsDoc(`What ${name} does each time, in a few words.`),
      `const ${camel}: ExportedHandlerScheduledHandler<Env> = (controller) => {`,
      `  console.info('${name}', Temporal.Instant.fromEpochMilliseconds(controller.scheduledTime).toString());`,
      '};',
      '',
      `export default ${camel};`,
    ],
    next: ({ schedule }) => [
      `Runs  ${schedule} in UTC, with no trigger to declare`,
      `Try   ${EXPLORER}, Cron Triggers`,
    ],
  },
  queue: {
    folder: 'queues',
    text: ({ name, camel, pascal }) => [
      ...jsDoc(`What one message of ${name} names: ids, never the data itself.`),
      `export interface ${pascal}Message {`,
      '  id: string;',
      '}',
      '',
      ...jsDoc(
        `What ${name} does with each message, in a few words. A message that throws is delivered again.`,
      ),
      `const ${camel}: ExportedHandlerQueueHandler<Env, ${pascal}Message> = (batch) => {`,
      '  for (const message of batch.messages) {',
      `    console.info('${name}', message.body.id);`,
      '    message.ack();',
      '  }',
      '};',
      '',
      `export default ${camel};`,
    ],
    next: ({ binding }) => [`Send  await env.${binding}.send({ id })`, `See   ${EXPLORER}`],
  },
  workflow: {
    folder: 'workflows',
    text: ({ name, pascal }) => [
      "import { WorkflowEntrypoint } from 'cloudflare:workers';",
      "import type { WorkflowEvent, WorkflowStep } from 'cloudflare:workers';",
      '',
      ...jsDoc(`What a run of ${name} starts from: ids, never the data itself.`),
      `interface ${pascal}Params {`,
      '  id: string;',
      '}',
      '',
      ...jsDoc(
        `What ${name} does, in a few words. Each step is retried until it succeeds, and runs once it has.`,
      ),
      `export default class ${pascal} extends WorkflowEntrypoint<Env, ${pascal}Params> {`,
      `  override async run(event: Readonly<WorkflowEvent<${pascal}Params>>, step: WorkflowStep) {`,
      '    const { id } = event.payload;',
      "    const startedAt = await step.do('start', async () => Temporal.Now.instant().toString());",
      "    await step.sleep('wait before finishing', '10 seconds');",
      "    return await step.do('finish', async () => ({ id, startedAt }));",
      '  }',
      '}',
    ],
    next: ({ binding }) => [
      `Start  await env.${binding}.create({ params: { id } })`,
      "Plan   export const cron = '0 8 * * *' in the file runs it on a schedule",
      `See    ${EXPLORER}, Workflows`,
    ],
  },
  'durable-object': {
    folder: 'durable-objects',
    text: ({ name, pascal }) => [
      "import { DurableObject } from 'cloudflare:workers';",
      '',
      ...jsDoc(
        `What one ${name} keeps, in a few words: every call to it runs one at a time, beside its own SQLite.`,
      ),
      `export default class ${pascal} extends DurableObject<Env> {`,
      '  constructor(ctx: DurableObjectState, env: Env) {',
      '    super(ctx, env);',
      "    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS visits (at INTEGER NOT NULL)');",
      '  }',
      '',
      '  /** Records a visit and answers how many there were. */',
      '  visit(): number {',
      '    const { sql } = this.ctx.storage;',
      "    sql.exec('INSERT INTO visits (at) VALUES (?)', Temporal.Now.instant().epochMilliseconds);",
      "    return sql.exec<{ visits: number }>('SELECT count(*) AS visits FROM visits').one().visits;",
      '  }',
      '}',
    ],
    next: ({ binding }) => [
      `Call  await env.${binding}.getByName(id).visit()`,
      `See   ${EXPLORER}, Durable Objects`,
    ],
  },
  email: {
    folder: 'email',
    text: ({ name }) => [
      ...jsDoc(`What mail to ${name} does, in a few words.`),
      'const receive: EmailExportedHandler<Env> = (message) => {',
      "  console.info('mail', message.rawSize);",
      '};',
      '',
      'export default receive;',
    ],
    next: ({ name }) => [
      'Runs  for mail Email Routing receives at that address, once deployed',
      `Try   curl -X POST '<address>/cdn-cgi/local/email?from=sender@example.net&to=${name}' --data-binary @message.eml`,
    ],
  },
} satisfies Record<string, Piece>;

/** A piece of the platform `nube gen` writes. */
export type PieceKind = keyof typeof PIECES;

/** Whether a word names a piece `nube gen` writes. */
export const isPieceKind = (kind: string): kind is PieceKind => Object.hasOwn(PIECES, kind);

/** An address one mailbox receives at, lowercase as Email Routing matches it. */
const ADDRESS = /^[a-z0-9._+\-]{1,64}@[a-z0-9\-]+(?:\.[a-z0-9\-]+)+$/v;

/**
 * Writes the file of one piece of the platform, `crons/<name>.ts` for a cron, which runs as it is: Nube reads
 * the trigger, the export and the binding it needs from the file.
 */
export const generatePiece = (directory: string, kind: PieceKind, name: string, schedule = '0 8 * * *') => {
  if (kind === 'email' ? !ADDRESS.test(name) : !isKebabCase(name)) {
    const example =
      kind === 'email'
        ? 'the address it receives, support@example.com'
        : 'kebab-case, such as process-lab-request';
    throw new TypeError(`Name the file after ${example}: ${name}`);
  }
  checkSchedule(join(PIECES[kind].folder, `${name}.ts`), schedule);
  const pascal = exportedClass(name);
  const names: PieceNames = {
    name,
    pascal,
    camel: `${pascal.charAt(0).toLowerCase()}${pascal.slice(1)}`,
    binding: exportBinding(name),
    schedule,
  };
  const { folder, text, next }: Piece = PIECES[kind];
  const file = writeModule(resolve(directory), join(folder, `${name}.ts`), `${text(names).join('\n')}\n`);
  return { file, kind, next: next(names) };
};
