/** The text of each module `.nube/` holds, one function per file. What they are generated from is discovered already. */
import { dirname, join, relative, sep } from 'node:path';

import type { ProjectOptions } from '.';
import type { McpConfiguration, OperationShape } from '../../core/application/manifest';
import { generatedModule, objectLiteral, relativeModule, withoutExtension } from './discover';

/** The root modules that complete the application, by what each one is, as paths from the project's root. */
export interface ApplicationModules {
  errors: string | undefined;
  verifier: string | undefined;
  context: string | undefined;
  capture: string | undefined;
  meter: string | undefined;
  /** `auth.ts`, when it exports `Scope`. */
  scopes: string | undefined;
  features: string | undefined;
  policy: string | undefined;
}

/** The lines a module has only when the project has what they are about. */
const when = (present: unknown, ...lines: readonly string[]): readonly string[] => (present ? lines : []);

/** `import <clause> from '<module>'`, only when the project has the module. */
const importing = (clause: string, module: string | undefined): readonly string[] =>
  module === undefined ? [] : [`import ${clause} from ${relativeModule(module)};`];

/** `config.ts`: what `nube.config.ts` states, as data the Worker carries. */
export const configurationModule = (mode: string, project: ProjectOptions): string =>
  generatedModule(
    mode,
    ["import type { WorkerOptions } from '@arbol-ai/nube/workers';"],
    [
      `export const application = ${JSON.stringify(project.application)} as const;`,
      `export const worker: WorkerOptions<Env> = ${JSON.stringify({ http: project.worker.http })};`,
    ]
  );

/**
 * `env.d.ts`: the bindings each mode declares, which Cloudflare's own inference turns into `Env`: a JSON value is
 * also its own literal type. A binding to one of the Worker's own classes is typed by the class.
 */
export const environmentModule = (
  mode: string,
  { env }: ProjectOptions,
  ownBindings: readonly string[]
): string => {
  const typed = ownBindings.length > 0;
  const text = generatedModule(
    mode,
    // The types of `Temporal`, for a project whose `lib` does not name them.
    ['/// <reference lib="esnext.temporal" />'],
    [
      "type Bindings = import('cf/config').InferEnv<",
      `  { env: ${JSON.stringify(env.production)} } | { env: ${JSON.stringify(env.development)} }`,
      '>;',
      ...when(typed, 'type OwnClasses = {', ...ownBindings, '};'),
      '',
      'declare global {',
      '  namespace Cloudflare {',
      typed
        ? '    interface Env extends Omit<Bindings, keyof OwnClasses>, OwnClasses {}'
        : '    interface Env extends Bindings {}',
      '  }',
      '  interface Env extends Cloudflare.Env {}',
      '}',
      '',
      'export {};',
    ]
  );
  return text;
};

/**
 * `routes/<folder>.ts` for each folder with middleware: the `defineHandler` whose handlers receive what that
 * folder's middleware and its parents' add.
 */
export const folderModules = (
  mode: string,
  output: string,
  folders: readonly { prefix: string; file: string }[]
): Record<string, string> => {
  const modules = folders.map(({ prefix }) => {
    const target = `routes/${prefix.slice(0, -1) || 'index'}.ts`;
    const added = folders
      .filter((parent) => prefix.startsWith(parent.prefix))
      .map(({ file }) => {
        const source = relative(dirname(join(output, target)), file)
          .split(sep)
          .join('/');
        return `MiddlewareData<typeof import(${JSON.stringify(withoutExtension(source))}).default>`;
      });
    const text = generatedModule(
      mode,
      ["import { routeDeclarations, type MiddlewareData } from '@arbol-ai/nube/bind';"],
      [`export const defineHandler=routeDeclarations<${added.join(' & ')}>();`]
    );
    return [target, text] as const;
  });
  return Object.fromEntries(modules);
};

/**
 * `base.ts`: the application `nube.config.ts` configures, completed by the project's own modules. `defineAuth`,
 * `defineCapture` and `defineMeter` run again: whatever those modules export, only their code joins. Only a
 * project with a capture or meter module loads that entry.
 */
export const baseModule = (
  mode: string,
  { application }: ProjectOptions,
  modules: ApplicationModules,
  describesMcp: boolean
): string => {
  const { errors, verifier, context, capture, meter, features, policy } = modules;
  const fromNube = [
    ...when(policy, 'definePolicy'),
    ...when(verifier, 'defineAuth'),
    'nube',
    ...when(!errors, 'standardErrors'),
  ];
  // Only modes that consume the Queue have a meter property in the generated config.
  const metering = application.meter
    ? 'meter: { ...application.meter, ...defineMeter(meter) }'
    : 'meter: defineMeter(meter)';
  const fields = [
    '...application',
    ...when(verifier, 'tokens: { ...application.tokens, ...defineAuth(verifier) }'),
    errors ? 'errors' : 'errors: standardErrors',
    ...when(describesMcp, application.mcp ? 'mcp: { ...mcp, ...application.mcp }' : 'mcp'),
    ...when(capture, 'capture: defineCapture(capture)'),
    ...when(meter, metering),
    ...when(features, 'features: Feature'),
    ...when(policy, 'policy: definePolicy(policy)'),
  ];
  const text = generatedModule(
    mode,
    [
      `import { ${fromNube.join(', ')} } from '@arbol-ai/nube';`,
      ...when(capture, "import { defineCapture } from '@arbol-ai/nube/capture';"),
      ...when(meter, "import { defineMeter } from '@arbol-ai/nube/meter';"),
      ...when(context, "import { bindContext } from '@arbol-ai/nube/bind';"),
      "import { application } from './config';",
      ...when(describesMcp, "import { mcp } from './mcp';"),
      ...importing('errors', errors),
      ...importing('verifier', verifier),
      ...importing('context', context),
      ...importing('capture', capture),
      ...importing('meter', meter),
      ...importing('{ Feature }', features),
      ...importing('policy', policy),
    ],
    [
      `const configured = nube<Env>({ ${fields.join(', ')} });`,
      `export const base = ${context ? 'bindContext(configured, context)' : 'configured'};`,
    ]
  );
  return text;
};

/**
 * `register.d.ts`: the registry every declaration is typed by. It holds the base's context, the application (its
 * token policy and shared scopes), the error catalog, the bindings, the features `meter.ts` lists, which a route's
 * `meter` and `usage.track()` name, the scopes `auth.ts` names, which its `permissions` take, and the features
 * `features.ts` names, which its `requires` and `features.has()` take, and the resources `policy.ts` names, which
 * its `access` and `access.check()` take.
 */
export const registerModule = (mode: string, modules: ApplicationModules): string => {
  const { errors, meter, scopes, features, policy } = modules;
  const text = generatedModule(
    mode,
    [
      "import type { base } from './base';",
      "import type { application } from './config';",
      ...importing('type errors', errors),
      ...when(meter, "import type { MeterFeatures } from '@arbol-ai/nube/meter';"),
      ...importing('type meter', meter),
      ...importing('type { Scope }', scopes),
      ...importing('type { Feature }', features),
      ...importing('type policy', policy),
    ],
    [
      'declare global {',
      '  interface NubeRegister {',
      '    base: typeof base;',
      '    application: typeof application;',
      ...when(errors, '    errors: typeof errors;'),
      '    env: Env;',
      ...when(meter, '    meter: MeterFeatures<typeof meter>;'),
      ...when(scopes, '    scopes: typeof Scope;'),
      ...when(features, '    features: typeof Feature;'),
      ...when(policy, '    policy: typeof policy;'),
      '  }',
      '}',
    ]
  );
  return text;
};

/**
 * `names.d.ts`: the names of the application's operations, for a rule of the project to compare. They are text, and not read
 * from the application's types, since the modules that hold those rules are part of the application.
 */
export const namesModule = (mode: string, operations: Readonly<Record<string, OperationShape>>): string => {
  // No rule reads the name of a former address.
  const names = Object.keys(operations).filter((name) => operations[name]?.became === undefined);
  const union = names.map((name) => `\n      | ${JSON.stringify(name)}`).join('') || ' never';
  const text = generatedModule(
    mode,
    [],
    [
      'declare global {',
      '  interface NubeRegister {',
      `    operations:${union};`,
      '  }',
      '}',
      '',
      'export {};',
    ]
  );
  return text;
};

/** `app.ts`: the application with every route and tool bound to it. */
export const applicationModule = (
  mode: string,
  imports: readonly string[],
  routes: readonly string[],
  tools: readonly string[]
): string => {
  const binders = [
    ...when(routes.length, 'bindRoute'),
    ...when(tools.length, 'bindTool'),
    'checkProjectPipeline',
  ];
  const modules = [...routes, ...tools].map((module) => `      ${module},`);
  // One call for every module: a call copies what is mounted so far, at run time and in the types.
  const mounted = modules.length ? ['  base', '    .mount(', ...modules, '    )'] : ['  base'];
  const text = generatedModule(
    mode,
    [
      `import { ${binders.join(', ')} } from '@arbol-ai/nube/bind';`,
      "import { base } from './base';",
      ...imports,
    ],
    ['export const app = checkProjectPipeline(', '  base,', ...mounted, '    .build()', ');']
  );
  return text;
};

/** What `worker.ts` adds to the application. */
export interface WorkerModuleParts {
  imports: readonly string[];
  servesMcp: boolean;
  /** The entries of each surface the Worker answers besides the application's operations. */
  surfaces: Record<'plainRoutes' | 'upgrades' | 'crons' | 'queues' | 'email', readonly string[]>;
  /** The exports of `workflows/`, `durable-objects/` and `entrypoints/`. */
  classes: readonly string[];
}

/** `worker.ts`: the Worker's handler and the classes it exports. */
export const workerModule = (
  mode: string,
  { worker, env }: ProjectOptions,
  { imports, servesMcp, surfaces, classes }: WorkerModuleParts
): string => {
  const own = Object.keys(worker.ownExports ?? {}).length > 0;
  const text = generatedModule(
    mode,
    [
      "import { createProjectWorker } from '@arbol-ai/nube/project';",
      "import type { WorkerRuntime } from '@arbol-ai/nube/workers';",
      ...when(servesMcp, "import { mcp } from '@arbol-ai/nube/mcp';"),
      ...when(own, "import { exports } from 'cloudflare:workers';"),
      "import { app } from './app';",
      "import { worker as options } from './config';",
      ...imports,
    ],
    [
      'const worker: WorkerRuntime<Env> = createProjectWorker(',
      '  app,',
      '  {',
      `    plainRoutes: ${objectLiteral(surfaces.plainRoutes)},`,
      `    upgrades: ${objectLiteral(surfaces.upgrades)},`,
      `    crons: [${surfaces.crons.join(', ')}],`,
      `    queues: ${objectLiteral(surfaces.queues)},`,
      `    email: ${objectLiteral(surfaces.email)},`,
      '  },',
      '  {',
      '    ...options,',
      ...when(servesMcp, '    transports: [mcp({scope:false})],'),
      ...when(own, `    own: { exports, bindings: ${JSON.stringify(worker.ownExports)} },`),
      ...when(mode === 'development', '    development: true,'),
      '  }',
      ');',
      '',
      'export default worker.handler;',
      ...classes,
      // The task store of the routes that declare `task`, when the project binds it.
      ...when(Object.hasOwn(env.production, 'NUBE_TASKS'), 'export const NubeTasks = worker.tasks;'),
    ]
  );
  return text;
};

/** `http.ts`: the handler the Worker serves, without the Workers runtime: what a project's tests call in Node. */
export const httpModule = (mode: string, servesMcp: boolean): string => {
  const transports = servesMcp ? ', transports: [mcp({scope:false})]' : '';
  const text = generatedModule(
    mode,
    [
      "import { createHttpHandler } from '@arbol-ai/nube';",
      ...when(servesMcp, "import { mcp } from '@arbol-ai/nube/mcp';"),
      "import { app } from './app';",
      "import { worker } from './config';",
    ],
    [
      '/** The API as the Worker serves it, below its base path and behind its middleware, for tests in Node. */',
      `export const handler = createHttpHandler(app, { ...worker.http${transports} });`,
    ]
  );
  return text;
};

/** `entry.ts`: the stable entry Cloudflare's plugin builds, whatever the Worker module exports. */
export const entryModule = (mode: string): string =>
  generatedModule(mode, [], ["export { default } from './worker';", "export * from './worker';"]);

/** `mcp.ts`: what `mcp/` describes of the MCP server in Markdown. */
export const markdownModule = (mode: string, described: McpConfiguration): string =>
  generatedModule(
    mode,
    ["import type { McpConfiguration } from '@arbol-ai/nube';"],
    [`export const mcp: McpConfiguration = ${JSON.stringify(described)};`]
  );
