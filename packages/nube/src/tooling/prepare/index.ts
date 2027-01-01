/**
 * `nube prepare`: writes the modules of `.nube/` from a project's files and its `nube.config.ts`. It reads
 * those files and never runs them.
 */
import { existsSync, lstatSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { normalizePath } from 'vite';

import type { ApplicationConfiguration } from '../../core/application/builder';
import type { AuthOptions } from '../../core/application/handler';
import type { CorsOptions } from '../../core/http/cors';
import type { TokenPolicy } from '../../core/identity/admission';
import type { OwnExports } from '../../workers/runtime';
import {
  discoverClasses,
  discoverEvents,
  discoverPlainRoutes,
  discoverRoutes,
  discoverTools,
  durableObjectBindings,
  Imports,
  queueBindings,
  rootModule,
  workflowBindings,
  writeGenerated,
} from './discover';
import type { OperationSource } from './discover';
import { conventionFolder, isVersioned, PROJECT_DIRECTORIES, projectFiles, routePath } from './files';
import type { ProjectFile } from './files';
import { mcpMarkdown } from './markdown';
import {
  applicationModule,
  baseModule,
  configurationModule,
  entryModule,
  environmentModule,
  folderModules,
  httpModule,
  markdownModule,
  registerModule,
  workerModule,
} from './modules';
import type { ApplicationModules } from './modules';
import { cronExpression, exportsConst, exportsDefault, queueConsumer, readProjectModule } from './source';
import type { QueueConsumer } from './source';

/**
 * What `nube.config.ts` configures: the application besides its code, the Worker's HTTP paths and the
 * bindings of each mode.
 */
export interface ProjectOptions {
  /** Identity, origin, token policy and limits. */
  application: Omit<
    ApplicationConfiguration<unknown>,
    'errors' | 'tokens' | 'telemetry' | 'capture' | 'mcp' | 'rateLimit' | 'meter' | 'features' | 'policy'
  > & {
    tokens: Omit<TokenPolicy, keyof AuthOptions>;
    /** The rate limiting binding's name, which the generated application checks against `Env`. */
    rateLimit?: { binding: string; retryAfter?: number };
    /**
     * The skills beside those of `mcp/`: the binding of their bucket, checked against `Env` too, and their
     * tool. And where a client signs a person in.
     */
    mcp?: { skillsBucket?: string; skillTool?: string; authorizationServer?: string };
    /**
     * The Queue the meter delivers through, `meter: { queue: true }` in `nube.config.ts`: its binding, which
     * Nube declares, and its name, which this Worker consumes. `meter.ts` states the rest.
     */
    meter?: { queue: { binding: string; name: string } };
  };
  /**
   * What the Worker serves: its base path, health path, token audiences and pinned origins, and whether the
   * project is a web app.
   */
  worker: {
    http: {
      basePath: string;
      healthPath: string;
      origins?: readonly string[];
      cors?: CorsOptions;
      audiences?: readonly string[];
      oauthClient?: { redirectPaths: readonly string[] };
      discovery?: { serverCard?: boolean; llmsTxt?: boolean };
    };
    webApp?: boolean;
    /** The bindings the Worker takes from its own exports, or has not in this environment. */
    ownExports?: OwnExports;
    /** Whether the project depends on `pg`, whose queries the Worker traces. */
    postgres?: boolean;
    /** Whether the Worker logs the message of each unexpected error. */
    showsMessages?: boolean;
    /**
     * The queue modules: the binding each one's file gives `env`, and the queue it consumes in this
     * environment.
     */
    queues?: { bound: Readonly<Record<string, string>>; named: (file: string) => string };
  };
  /** The bindings each mode declares, as `cf/config` states them: the generated `Env` is inferred from them. */
  env: {
    production: Readonly<Record<string, unknown>>;
    development: Readonly<Record<string, unknown>>;
  };
}

/** What preparing a project found, for the plugin that reconfigures the Worker when it changes. */
export interface PreparedProject {
  basePath: string;
  /** The project's root. */
  directory: string;
  /** The mode the modules were prepared for: it selects `.dev` and `.prod` modules. */
  mode: string;
  /** Whether any generated module changed. */
  changed: boolean;
  /**
   * Each generated module of `.nube/`, by its path as Vite writes it: what the files say until another
   * command prepares them.
   */
  generated: ReadonlyMap<string, string>;
  /** The Durable Object modules, whose classes the Worker exports. */
  durableObjects: string[];
  /** The Workflow modules, whose classes the Worker exports, each with the schedule it states as a literal. */
  workflows: { name: string; file: string; cron: string | undefined }[];
  /** The entrypoint modules, whose `WorkerEntrypoint` classes the Worker exports by name. */
  entrypoints: string[];
  /** Each cron module and the schedule it states as a literal, which becomes the Worker's trigger. */
  crons: { file: string; cron: string | undefined }[];
  /** The queues the queue modules consume, each with the settings it states: the Worker's consumer triggers. */
  queues: { name: string; consumer: QueueConsumer }[];
  /** The addresses the email modules are named after: the Worker's email trigger. */
  email: string[];
  /** `auth.ts`, when it exports `Scope`. */
  scopes: string | undefined;
  /** Whether the project has `meter.ts`, whose usage the Worker consumes from the meter's queue. */
  meter: boolean;
  /** Whether the project is a web app, whose build Cloudflare serves as static assets. */
  webApp: boolean;
  /** Whether the Worker serves MCP at `/mcp`. */
  mcp: boolean;
  /** The paths of the routes outside a version, which reach the Worker before a web app's static assets. */
  plainRoutes: string[];
  /** The file each operation is declared in. */
  operations: OperationSource[];
  /** Every module discovery read, which the plugin watches. */
  files: string[];
  /** How many modules each convention holds. */
  modules: Record<string, number>;
}

/** The root modules a project may have, each at most once: `errors.ts`, `auth.ts`, … */
export const ROOT_MODULES = ['errors', 'auth', 'context', 'capture', 'meter', 'features', 'policy'];

/** Whether the project is a web app. */
const discoverWebApp = (root: string, project: ProjectOptions): boolean => {
  if (!project.worker.webApp) {
    return false;
  }
  const { basePath } = project.worker.http;
  if (basePath === '' || basePath === '/') {
    throw new TypeError('A web app answers at the root: keep the API below http.basePath, /api by default.');
  }
  for (const directory of ['app', 'public']) {
    conventionFolder(root, directory);
  }
  if (!existsSync(join(root, 'app/routes/__root.tsx'))) {
    throw new TypeError(
      'index.html makes this project a web app, whose pages TanStack Router serves from app/routes/: add app/routes/__root.tsx, or remove index.html.',
    );
  }
  return true;
};

/**
 * The optional modules that complete the application. `auth.ts` says who enters, by its default export, and
 * names the scopes that type `permissions`; `features.ts` names the features that type `requires`.
 */
const applicationModules = (root: string, project: ProjectOptions): ApplicationModules => {
  const found = Object.fromEntries(ROOT_MODULES.map((name) => [name, rootModule(root, name)]));
  const { errors, context, capture, meter, features, policy } = found;
  const former = rootModule(root, 'verifier');
  if (former) {
    throw new TypeError(
      `${former} is not read: its default export goes in auth.ts, beside Scope. Move defineAuth there and delete ${former}.`,
    );
  }
  const file = found.auth;
  const scopes = file && exportsConst(root, join(root, file), 'Scope') ? file : undefined;
  const auth = file && exportsDefault(root, join(root, file)) ? file : undefined;
  if (features && !exportsConst(root, join(root, features), 'Feature')) {
    throw new TypeError(
      `${features} names the features an organization can have enabled: export const Feature = defineFeatures({ features, resolve }).`,
    );
  }
  if (!meter && project.application.meter) {
    throw new TypeError(
      'meter: { queue: true } in nube.config.ts delivers the usage meter.ts declares: add meter.ts with defineMeter.',
    );
  }
  for (const module of [errors, context, capture, meter, features, policy]) {
    if (module) {
      readProjectModule(root, join(root, module), 'config');
    }
  }
  return { errors, auth, context, capture, meter, scopes, features, policy };
};

/** Whether a module of `routes/` is a folder's middleware. */
const isMiddleware = ({ name }: ProjectFile): boolean => {
  const own = name.split('/').at(-1);
  return own === '_middleware';
};

/**
 * Refuses middleware no route would run: it wraps the API routes below its folder, and a plain route has
 * none.
 */
const checkMiddleware = (name: string): void => {
  const folder = name.split('/').filter((segment) => !segment.startsWith('('));
  if (folder.length > 1 && !isVersioned(name)) {
    throw new TypeError(
      `routes/${name}.ts wraps no API route: middleware belongs at routes/ or below a version, such as routes/v1/_middleware.ts.`,
    );
  }
};

/** Whether a module of `routes/` answers a WebSocket upgrade: `<name>.upgrade.ts`. */
const isUpgrade = ({ name }: ProjectFile): boolean => name.endsWith('.upgrade');

/** The source files of each convention directory, those of `routes/` by what they are. */
const conventionFiles = (root: string, mode: string) => {
  const files = Object.fromEntries(
    PROJECT_DIRECTORIES.map((name) => [name, projectFiles(root, name, mode)]),
  ) as Record<(typeof PROJECT_DIRECTORIES)[number], ProjectFile[]>;
  const answering = files.routes.filter((file) => !isMiddleware(file) && !isUpgrade(file));
  return {
    files,
    middleware: files.routes.filter(isMiddleware),
    upgrades: files.routes.filter(isUpgrade),
    routes: answering.filter(({ name }) => isVersioned(name)),
    plainRoutes: answering.filter(({ name }) => !isVersioned(name)),
  };
};

/** Refuses what a build could not serve: a generated folder that is a link, or a folder whose files moved. */
const checkProject = (root: string, output: string): void => {
  if (existsSync(output) && lstatSync(output).isSymbolicLink()) {
    throw new TypeError('The generated .nube directory cannot be a symlink.');
  }
  if (existsSync(join(root, 'middleware'))) {
    throw new TypeError('Middleware belongs in routes/**/_middleware.ts.');
  }
  if (existsSync(join(root, 'pages'))) {
    throw new TypeError(
      'pages/ is part of routes/ now: move pages/hooks/lab-results.post.ts to routes/hooks/lab-results.post.ts, and pages/index.ts to routes/index.get.ts. Their addresses stay the same.',
    );
  }
};

/**
 * Prepares the project at `directory` for a mode, `development` or `production`: discovers its modules,
 * refuses what would build a Worker other than the one its files describe, and writes `.nube/`, or leaves it
 * as it was.
 */
export const prepareProject = (
  directory: string,
  mode: string,
  project: ProjectOptions,
  { write = true }: { write?: boolean } = {},
): PreparedProject => {
  const root = resolve(directory);
  const output = join(root, '.nube');
  checkProject(root, output);
  const modules = applicationModules(root, project);
  const { files, middleware, upgrades, routes: routeFiles, plainRoutes } = conventionFiles(root, mode);
  for (const { file, name } of middleware) {
    checkMiddleware(name);
    readProjectModule(root, file, 'middleware');
  }
  // The modules only the generated Worker imports, which may use the application but not the Worker.
  const workerFiles = [
    ...plainRoutes,
    ...(['queues', 'email', 'workflows', 'durable-objects', 'entrypoints'] as const).flatMap(
      (kind) => files[kind],
    ),
  ];
  for (const { file } of workerFiles) {
    readProjectModule(root, file, 'worker');
  }
  // Each cron module's schedule, when it states it as a literal: the Worker's triggers.
  const schedules = files.crons.map(({ file }) => ({ file, cron: cronExpression(root, file) }));
  // What mcp/ describes of the MCP server in Markdown.
  const described = mcpMarkdown(root);

  const application = new Imports(output);
  const folders = middleware
    .map(({ file, name }, index) => ({
      prefix: name.slice(0, -'_middleware'.length),
      file,
      id: application.add(`middleware_${index}`, file),
    }))
    .toSorted((left, right) => left.prefix.length - right.prefix.length);
  const routes = discoverRoutes(root, routeFiles, application, folders);
  const tools = discoverTools(root, files.mcp, application);
  // A route or a tool that MCP serves, or what describes the server, needs the MCP transport.
  const describesMcp = described !== undefined || project.application.mcp !== undefined;
  const servesMcp = routes.mcp || tools.modules.length > 0 || describesMcp;

  const worker = new Imports(output);
  const sockets = upgrades.map(({ file, name }, index) => {
    const path = routePath(name.slice(0, -'.upgrade'.length));
    const imported = worker.add(`socket_${index}`, file);
    return `${JSON.stringify(path)}: ${imported}`;
  });
  const plain = discoverPlainRoutes(root, plainRoutes, worker, {
    http: project.worker.http,
    transports: servesMcp ? [{ path: '/mcp' }] : [],
  });
  const crons = files.crons.map(({ file, name }, index) => {
    worker.add(`cron_${index}, { cron as schedule_${index} }`, file);
    const quotedName = JSON.stringify(name);
    return `{ name: ${quotedName}, cron: schedule_${index}, handler: cron_${index} }`;
  });
  const queueName = project.worker.queues?.named ?? ((name: string) => name);
  const queues = discoverEvents(
    'queues',
    files.queues.map(({ name, file }) => ({ name: queueName(name), file })),
    worker,
  );
  const email = discoverEvents('email', files.email, worker);
  const classes = new Set(['NubeTasks']);
  // A class whose `this.env` lacks a binding the Worker takes from its own exports is completed with it.
  const completes = Object.keys(project.worker.ownExports ?? {}).length > 0;
  const withEnv = (imported: string) => (completes ? `worker.complete(${imported})` : imported);
  const workflows = discoverClasses('workflows', files.workflows, worker, {
    classes,
    exported: (imported, name) => `worker.workflow(${JSON.stringify(name)}, ${imported})`,
  });
  const durableObjects = discoverClasses('durable-objects', files['durable-objects'], worker, {
    classes,
    exported: withEnv,
  });
  const entrypoints = discoverClasses('entrypoints', files.entrypoints, worker, {
    classes,
    exported: withEnv,
  });
  const ownBindings = [
    ...durableObjectBindings(project, files['durable-objects'], new Imports(output)),
    ...workflowBindings(files.workflows, new Imports(output)),
    ...queueBindings(project.worker.queues?.bound ?? {}, files.queues, new Imports(output)),
  ];
  const webApp = discoverWebApp(root, project);

  const generated: Record<string, string> = {
    'config.ts': configurationModule(mode, project),
    'env.d.ts': environmentModule(mode, project, ownBindings),
    ...folderModules(mode, output, folders),
    'base.ts': baseModule(mode, project, modules, described !== undefined),
    'register.d.ts': registerModule(mode, modules),
    'app.ts': applicationModule(mode, application.lines, routes.modules, tools.modules),
    'worker.ts': workerModule(mode, project, {
      imports: worker.lines,
      servesMcp,
      surfaces: { plainRoutes: plain.entries, upgrades: sockets, crons, queues, email },
      classes: [...workflows, ...durableObjects, ...entrypoints],
    }),
    'http.ts': httpModule(mode, servesMcp),
    'entry.ts': entryModule(mode),
    ...(described ? { 'mcp.ts': markdownModule(mode, described) } : {}),
  };
  // Only a project with mcp/ Markdown has mcp.ts.
  const changed = write && writeGenerated(output, generated, ['mcp.ts']);
  const prepared: PreparedProject = {
    directory: root,
    basePath: project.worker.http.basePath,
    mode,
    changed,
    generated: new Map(
      Object.entries(generated).map(([name, text]) => [normalizePath(join(output, name)), text]),
    ),
    durableObjects: files['durable-objects'].map(({ file }) => file),
    workflows: files.workflows.map(({ name, file }) => ({ name, file, cron: cronExpression(root, file) })),
    entrypoints: files.entrypoints.map(({ file }) => file),
    crons: schedules,
    queues: files.queues.map(({ name, file }) => {
      const { deadLetterQueue, ...consumer } = queueConsumer(root, file);
      const deadLetters = deadLetterQueue ? { deadLetterQueue: queueName(deadLetterQueue) } : {};
      return { name: queueName(name), consumer: { ...consumer, ...deadLetters } };
    }),
    email: files.email.flatMap(({ name }) => (name === '_default' ? [] : [name])),
    scopes: modules.scopes,
    meter: modules.meter !== undefined,
    webApp,
    mcp: servesMcp,
    plainRoutes: plain.paths.toSorted(),
    operations: [...routes.sources, ...tools.sources],
    files: Object.values(files)
      .flat()
      .map(({ file }) => file),
    modules: {
      ...Object.fromEntries(Object.entries(files).map(([kind, entries]) => [kind, entries.length])),
      routes: routeFiles.length,
      plainRoutes: plainRoutes.length,
      middleware: middleware.length,
    },
  };
  return prepared;
};
