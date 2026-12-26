/**
 * What a file gives its Worker with nothing declared: `durable-objects/`, `workflows/` and `queues/` each export
 * or consume by the file's name and bind it to `env`, `env.DAY_SCHEDULE` for `durable-objects/day-schedule.ts`.
 * What the options state always wins, and an environment apart from production gets its own.
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { bindings, exports } from 'cf/config';
import type { WorkerConfig } from 'cf/config';

import { isKebabCase, isRecord } from '../core/internal/checks';
import { exportBinding, exportedClass, projectFiles } from '../tooling/prepare/files';
import type { OwnExports } from '../workers/runtime';
import { PREVIEWS, isPreview, reachesOwnExport } from './environments';
import type { Environment } from './environments';
import type { NubeOptions, Phase } from './options';

/** The project a build reads its files from, and the Worker production deploys it as. */
export interface BuiltProject {
  root: string;
  service: string;
  phase: Phase;
}

/** The first compatibility date whose Workers reach their own exports through `exports`. */
const OWN_EXPORTS_DATE = '2025-11-17';

/** The names of the modules in one of the project's folders, `day-schedule` for `day-schedule.ts`. */
const moduleNames = (
  { root, phase }: BuiltProject,
  folder: 'durable-objects' | 'workflows' | 'queues'
): string[] => {
  const names = existsSync(join(root, folder))
    ? projectFiles(root, folder, phase).map(({ name }) => name)
    : [];
  // A name that is not kebab-case names no binding; prepare refuses the class modules that have one.
  return names.filter((name) => isKebabCase(name));
};

/** The most characters a queue's name takes. */
const MAX_QUEUE_NAME = 63;

/**
 * The queue of a module of `queues/`, `orders-reminders`: an account's queues share their names, so each carries its
 * Worker's, and an environment apart, which is a Worker of its own, has its own.
 */
export const queueName = (
  service: string,
  file: string,
  environment: Pick<Environment, 'name' | 'apart'>
): string => {
  const worker =
    environment.apart && environment.name !== PREVIEWS ? `${service}-${environment.name}` : service;
  const name = `${worker}-${file}`;
  if (name.length > MAX_QUEUE_NAME) {
    throw new TypeError(
      `queues/${file}.ts: its queue would be ${name}, longer than the ${MAX_QUEUE_NAME} characters a queue's name takes.`
    );
  }
  return name;
};

/** The queue a module of `queues/` consumes: the one `env` binds under the module's name, or its own. */
export const consumedQueue = (
  service: string,
  file: string,
  { options: { env = {} }, ...environment }: Environment
): string => {
  const stated = (env as Record<string, unknown>)[exportBinding(file)];
  return isRecord(stated) && stated.type === 'queue' && typeof stated.name === 'string'
    ? stated.name
    : queueName(service, file, environment);
};

/** Production's queue of a module of `queues/`. */
const productionQueue = (service: string, file: string): string =>
  queueName(service, file, { name: 'production', apart: false });

/** The keys of `env` that send to a queue. */
const queueKeys = (env: Record<string, unknown>, queue: string): string[] =>
  Object.entries(env).flatMap(([key, binding]) =>
    isRecord(binding) && binding.type === 'queue' && binding.name === queue ? [key] : []
  );

/** The queues of `queues/` the options bind to nothing, by the binding their file gives them. */
export const boundQueues = (project: BuiltProject, stated: NubeOptions): Map<string, string> => {
  const env: Record<string, unknown> = stated.env ?? {};
  const unbound = moduleNames(project, 'queues').filter(
    (name) =>
      !queueKeys(env, productionQueue(project.service, name)).length &&
      !Object.hasOwn(env, exportBinding(name))
  );
  return new Map(unbound.map((name) => [exportBinding(name), name]));
};

/** The bindings to the classes of `durable-objects/` the options bind under no key. */
const durableObjectNamespaces = (project: BuiltProject, stated: NubeOptions): Record<string, unknown> => {
  const { service } = project;
  const env: Record<string, unknown> = stated.env ?? {};
  const bound = new Set(
    Object.values(env).flatMap((binding) =>
      reachesOwnExport(binding, service) ? [(binding as { exportName?: string }).exportName] : []
    )
  );
  const unbound = moduleNames(project, 'durable-objects').filter(
    (name) => !bound.has(exportedClass(name)) && !Object.hasOwn(env, exportBinding(name))
  );
  return Object.fromEntries(
    unbound.map((name) => [
      exportBinding(name),
      bindings.durableObject({ worker: service, exportName: exportedClass(name) }),
    ])
  );
};

/**
 * The options with the bindings the project's files give. An environment apart sends to queues of its own,
 * `orders-staging-reminders`, which its Worker consumes; a Worker Preview, which consumes none, is given none.
 */
export const withFileBindings = (
  project: BuiltProject,
  stated: NubeOptions,
  environment: string
): NubeOptions => {
  const apart = environment !== 'production' && environment !== 'development';
  const env: Record<string, unknown> = stated.env ?? {};
  const unbound = [...boundQueues(project, stated)];
  const { service } = project;
  const production = apart
    ? []
    : unbound.map(([key, name]) => [key, bindings.queue({ name: productionQueue(service, name) })] as const);
  const withBindings = {
    ...stated,
    env: { ...durableObjectNamespaces(project, stated), ...Object.fromEntries(production), ...env },
  } as NubeOptions;
  const { environments = {} } = stated;
  const own = Object.hasOwn(environments, environment) ? environments[environment] : undefined;
  if (!apart || !own || environment === PREVIEWS) {
    return withBindings;
  }
  const consumed = moduleNames(project, 'queues').flatMap((name) =>
    queueKeys(env, productionQueue(service, name)).map((key) => [key, name] as const)
  );
  const queues = [...unbound, ...consumed].map(
    ([key, name]) =>
      [key, bindings.queue({ name: queueName(service, name, { name: environment, apart }) })] as const
  );
  const ownEnv = { ...Object.fromEntries(queues), ...own.env } as NubeOptions['env'];
  return {
    ...withBindings,
    environments: { ...environments, [environment]: { ...own, env: ownEnv } },
  };
};

/** Refuses a compatibility date from before a Worker reached its own exports, which `what` needs. */
const checkOwnExports = (options: NubeOptions, what: string, why: string): void => {
  if (options.compatibilityDate < OWN_EXPORTS_DATE) {
    throw new TypeError(`${what} needs compatibilityDate ${OWN_EXPORTS_DATE} or later${why}`);
  }
};

/**
 * The bindings to its own classes a Worker Preview reads from `exports`: a binding by the Worker's name reaches
 * what production deployed, its Durable Objects' data included, even from a Preview of that same Worker.
 */
const previewExports = (options: NubeOptions, service: string): OwnExports => {
  const own = Object.entries(options.env ?? {}).filter(([, binding]) => reachesOwnExport(binding, service));
  if (own.length) {
    const keys = own.map(([key]) => key).join(', ');
    const why = ": a Preview reaches its own classes, not production's, from that date.";
    checkOwnExports(options, `environments.${PREVIEWS}: ${keys}`, why);
  }
  return Object.fromEntries(
    own.map(([key, binding]) => {
      const { exportName = 'default', props } = binding as {
        exportName?: string;
        props?: Record<string, unknown>;
      };
      return [key, { exportName, ...(props ? { props } : {}) }];
    })
  );
};

/** The bindings a Worker Preview has not, each with what its use then says. */
const missingFromPreview = (
  project: BuiltProject,
  options: NubeOptions,
  workflows: readonly (readonly [string, string])[]
): OwnExports => {
  const queues = [...boundQueues(project, options)].map(([key, name]) => {
    const missing = `${key}: a Worker Preview consumes no queue, so queues/${name}.ts would never run. Deploy an environment such as staging, or declare ${key} in environments.${PREVIEWS}.env.`;
    return [key, { missing }] as const;
  });
  const runs = workflows.map(([key, name]) => {
    const missing = `${key}: a Worker Preview has no Workflows of its own. Deploy an environment such as staging to run workflows/${name}.ts.`;
    return [key, { missing }] as const;
  });
  return Object.fromEntries([...queues, ...runs]);
};

/**
 * The bindings the Worker takes from its own `exports`, of `cloudflare:workers`: its Workflows, and in a Worker
 * Preview its other classes. A Preview runs no Workflow, since one by name would run production's.
 */
export const ownExports = (
  project: BuiltProject,
  options: NubeOptions,
  environment: Environment
): OwnExports => {
  const workflows = moduleNames(project, 'workflows').map((name) => [exportBinding(name), name] as const);
  for (const [key, name] of workflows) {
    checkOwnExports(options, `workflows/${name}.ts`, ', from which a Worker reaches its own Workflows.');
    if (options.env && Object.hasOwn(options.env, key)) {
      throw new TypeError(`${key} is the binding of workflows/${name}.ts: remove it from env.`);
    }
  }
  if (isPreview(environment)) {
    return {
      ...previewExports(options, project.service),
      ...missingFromPreview(project, options, workflows),
    };
  }
  return Object.fromEntries(workflows.map(([key, name]) => [key, { exportName: exportedClass(name) }]));
};

/**
 * What the Worker exports: a Durable Object class for each module of `durable-objects/`, over SQLite, a Workflow for
 * each of `workflows/`, on the schedule it states, and whatever the options state, which wins. Only production and
 * development follow a schedule, and a Worker Preview exports no Workflow.
 */
export const workerExports = (
  project: BuiltProject,
  environment: Environment,
  stated: WorkerConfig['exports'],
  workflows: { worker: string; files: readonly { name: string; cron: string | undefined }[] }
): Pick<WorkerConfig, 'exports'> => {
  const durableObjects = moduleNames(project, 'durable-objects').map(
    (name) => [exportedClass(name), exports.durableObject({ storage: 'sqlite' })] as const
  );
  const runs = (isPreview(environment) ? [] : workflows.files).map(({ name, cron }) => {
    const schedule = cron !== undefined && !environment.apart ? { schedules: cron } : {};
    // An account's Workflows share their names, so each carries its Worker's.
    const workflow = exports.workflow({ name: `${workflows.worker}-${name}`, ...schedule });
    return [exportedClass(name), workflow] as const;
  });
  const declared = { ...Object.fromEntries([...durableObjects, ...runs]), ...stated };
  return Object.keys(declared).length ? { exports: declared as NonNullable<WorkerConfig['exports']> } : {};
};
