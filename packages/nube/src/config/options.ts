/**
 * What `nube.config.ts` states, and what follows from it: the application and the Worker that Cloudflare's
 * plugin builds.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { bindings, triggers } from 'cf/config';
import type { ContainerConfig, WorkerConfig } from 'cf/config';

import { CLIENT_METADATA_PATH } from '../core/documents/discovery';
import type { CorsOptions } from '../core/http/cors';
import type { ProblemTypes } from '../core/http/problems';
import type { MachineTokenPolicy, TokenDevelopment } from '../core/identity/admission';
import { isKebabCase, isRecord } from '../core/internal/checks';
import type { ProjectOptions } from '../tooling/prepare';
import type { QueueConsumer } from '../tooling/prepare/source';
import { isPreview, PREVIEWS, reachesOwnExport, readsOwnExport, resolveEnvironment } from './environments';
import type { Environment } from './environments';
import { boundQueues, consumedQueue, ownExports, withFileBindings, workerExports } from './file-bindings';

/** Where the Worker runs: `development` under `vp dev`, `production` in every build. */
export type Phase = 'development' | 'production';

/**
 * How the service's callers prove who they are. An address may come from a variable of the build that is not
 * set.
 */
export interface TokenOptions {
  /**
   * The authorization server that issues the API's access tokens, exactly as their `iss` claim names it, such
   * as `https://auth.example.com`: any OAuth 2.0 or OpenID Connect issuer that signs JWT access tokens.
   */
  issuer?: string | undefined;
  /** Where the issuer publishes its signing keys, when its metadata does not name it. */
  jwksUri?: string | undefined;
  /** Where the issuer signs a person in, for the OpenAPI document: `<issuer>/authorize` unless stated. */
  authorizationUrl?: string | undefined;
  /** Where the issuer answers tokens, for the OpenAPI document: `<issuer>/token` unless stated. */
  tokenUrl?: string | undefined;
  /**
   * The development token `vp dev` accepts, in the binding `DEVELOPMENT_TOKEN` unless this names another;
   * `false` for none. No deployed Worker carries it.
   */
  development?: Partial<TokenDevelopment> | false;
  /** A separate issuer for a scoped HTTP route that explicitly permits service actors. */
  machine?: MachineTokenPolicy;
}

/** What a project states of its application, and of the Worker's settings as Cloudflare names them. */
export interface NubeOptions extends Omit<WorkerConfig, 'name' | 'entrypoint' | 'env'> {
  /** The service's name: the Worker's, the MCP server's and the scopes' prefix. */
  name?: string;
  /** The prefix of the project's own scopes; by default, its name. */
  namespace?: string;
  /** Exact scopes issued by another service that the project's routes and tools may require. */
  externalScopes?: readonly string[];
  /** The human name OpenAPI, the MCP server and OAuth discovery show; by default, the name. */
  title?: string;
  /** What the service is for, in a sentence or two, which OpenAPI publishes as `info.description`. */
  description?: string;
  /**
   * The service's icon, which MCP clients show and the Server Card and the web app's OAuth client name: a
   * path on the origin or an HTTPS URL.
   */
  icon?: string | false;
  /**
   * Which standard discovery documents the Worker serves besides OAuth protected-resource metadata; each is
   * on by default where it applies, and `false` turns it off.
   */
  discovery?: {
    /**
     * The MCP Server Card at `/mcp/server-card`, when the project serves MCP.
     *
     * @default true
     */
    serverCard?: boolean;
    /**
     * The web app's OAuth Client ID Metadata Document at `/oauth/client.json`, whose URL is its `client_id`.
     * Only a project with a web app has one.
     *
     * @default true
     */
    oauthClient?:
      | boolean
      | {
          /**
           * The paths the authorization server may send the person back to.
           *
           * @default ['/callback']
           */
          redirectPaths: readonly string[];
        };
    /**
     * `/llms.txt` and the pages it lists, which tell an agent how to call the API.
     *
     * @default true
     */
    llmsTxt?: boolean;
  };
  /**
   * What each group of routes holds, by the group's name, which OpenAPI publishes as its tag's description:
   * `{ Notes: "The notes of the caller's organization." }`.
   */
  groups?: Readonly<Record<string, string>>;
  /**
   * Names each route by its resources in OpenAPI and in the web client: `notes.versions.get` and
   * `api.notes.versions.get()`, instead of `getNoteVersion` and `api.notes.getVersion()`. Turning it on
   * renames the methods of every client generated from the document.
   *
   * @default false
   */
  resourceNames?: boolean;
  /** The version OpenAPI, the MCP server and `/health` report; by default, the package's version. */
  version?: string;
  /**
   * Names the service keeps to itself, such as the provider it runs on: `['acme', 'acme cloud']`. `nube
   * check` refuses a route, a tool or an error whose contract says one.
   */
  forbiddenWords?: readonly string[];
  /**
   * The production HTTPS origin: the custom domain, route or `workers.dev` subdomain it is served at. A
   * Preview takes none.
   */
  origin: string;
  /**
   * What the `type` of a problem starts with, before its code: `{ project:
   * 'https://docs.example.com/problems/' }`. A URN by default.
   */
  problemTypes?: ProblemTypes;
  /** The issuer of the API's access tokens, and the development token of `vp dev`. */
  tokens?: TokenOptions;
  /** Where the API answers, and to whom. */
  http?: {
    /**
     * What every operation's path starts with, before its version. It is part of the audience of an access
     * token.
     *
     * @default '/api'
     */
    basePath?: string;
    /**
     * Where the Worker says that it runs, which asks no dependency and needs no token.
     *
     * @default '/health'
     */
    healthPath?: string;
    /** The web apps at other origins that may call the API from a browser: none without it. */
    cors?: CorsOptions;
    /**
     * What an access token may be for besides `<request origin><basePath>`, such as the origin of a proxy
     * that serves the API too.
     */
    audiences?: readonly string[];
  };
  /**
   * The request body limit of every operation that sets none, in bytes: 32 KiB.
   *
   * @default 32_768
   */
  maxBodyBytes?: number;
  /**
   * The output limit of every operation that sets none, in bytes: 256 KiB.
   *
   * @default 262_144
   */
  maxOutputBytes?: number;
  /**
   * Whether the log of a deployed Worker says the message of each unexpected error, which may hold personal
   * data, such as a patient's name or document. Passwords, tokens, cookies and keys are hidden all the same,
   * and no caller, span or other service receives it. An environment may state its own.
   *
   * @default 'withheld'
   */
  errorMessages?: 'withheld' | 'logged';
  /** A rate limiting binding every HTTP and MCP call passes, per organization and actor. */
  rateLimit?: {
    /** The name of the binding in `env`, `'RATE_LIMITER'`, whose limit and period `env` states. */
    binding: string;
    /**
     * The seconds a refused caller is told to wait, in `Retry-After`: the period of the limit.
     *
     * @default 60
     */
    retryAfter?: number;
  };
  /** What the MCP server serves beside its tools and the Markdown of `mcp/`. */
  mcp?: {
    /**
     * An R2 binding of `env`, `'SKILLS'`, with skills that change without a deployment: each a folder
     * `<name>/SKILL.md` beside the files it names. Without it, the skills are those of `mcp/skills/`.
     */
    skillsBucket?: string;
    /**
     * The name of a tool that reads the skills, `'read_skill'`, for clients that import only tools. None
     * without it.
     */
    skillTool?: string;
    /**
     * Where an MCP client registers and signs a person in, `'https://mcp.example.com'`, when it is a server
     * in front of `tokens.issuer`, which still signs the tokens. The HTTP API keeps naming the issuer.
     *
     * @default tokens.issuer
     */
    authorizationServer?: string;
  };
  /** How usage reaches the billing provider. */
  meter?: {
    /**
     * Whether usage waits in a Queue that Nube declares, which sends it again while the provider is down.
     * Without it, usage is sent once, after the response.
     *
     * @default false
     */
    queue?: boolean;
  };
  /** The Container applications the Worker's Durable Objects run, from `cf/config`'s `defineContainer`. */
  containers?: ContainerConfig[];
  /** The Worker's bindings, from `cf/config`'s `bindings`; the generated `Env` is inferred from them. */
  env?: WorkerConfig['env'];
  /**
   * Whether `vp dev` connects the bindings that only run on Cloudflare, such as Workers AI, to the account
   * you are logged in to. With `false` it starts without an account, and calling one fails.
   *
   * @default true
   */
  remoteBindings?: boolean;
  /**
   * The port of the debugger of `vp dev`: a free one by default, one of yours, such as 9229, or `false` for
   * none.
   */
  inspectorPort?: number | false;
  /** The account's Secrets Store the Worker reads. */
  secretsStore?: {
    /** The store's id, as the Cloudflare dashboard shows it. It is no secret. */
    id: string;
    /**
     * The names of the secrets. Each is a binding of that name, whose value `await env.LABORATORY_KEY.get()`
     * reads.
     */
    secrets: readonly string[];
  };
  /**
   * What each environment changes over these options: `vp build --mode staging` builds `staging`, and
   * `preview` is the Worker's Previews. A shared binding that would reach production's data is refused.
   */
  environments?: Readonly<Record<string, EnvironmentOptions>>;
}

/** What an environment states over the shared options: any of them but the service's name and namespace. */
export type EnvironmentOptions = Partial<Omit<NubeOptions, 'name' | 'namespace' | 'environments'>>;

/**
 * The Worker's observability, on by default: Workers Logs with invocation logs, which index Nube's `nube.*`
 * lines, Workers traces, whose spans Nube names, and Workers Issues, which groups failures; query strings are
 * redacted.
 */
const observability = (
  own: WorkerConfig['observability'] = {},
): NonNullable<WorkerConfig['observability']> => {
  const enabled = own.enabled ?? true;
  return {
    enabled,
    redactQueryString: true,
    ...own,
    logs: { enabled, invocationLogs: true, ...own.logs },
    traces: { enabled, ...own.traces },
    issues: { enabled, ...own.issues },
  };
};

/** A Worker and scope namespace name: lowercase letters, digits and single hyphens, 2 to 63 characters. */
const SERVICE_NAME = { min: 2, max: 63 };

/** The options that configure the application or the generated project, never the Worker itself. */
const NUBE_KEYS = new Set<string>([
  'name',
  'namespace',
  'externalScopes',
  'title',
  'description',
  'icon',
  'discovery',
  'groups',
  'resourceNames',
  'version',
  'forbiddenWords',
  'origin',
  'problemTypes',
  'tokens',
  'http',
  'maxBodyBytes',
  'maxOutputBytes',
  'errorMessages',
  'rateLimit',
  'mcp',
  'meter',
  'env',
  'remoteBindings',
  'inspectorPort',
  'secretsStore',
  'environments',
  'containers',
]);

/** The Worker's own settings among the options: everything Cloudflare names. */
const workerSettings = (options: NubeOptions): Omit<WorkerConfig, 'name' | 'entrypoint' | 'env'> => {
  const worker = Object.fromEntries(Object.entries(options).filter(([key]) => !NUBE_KEYS.has(key)));
  return worker as Omit<WorkerConfig, 'name' | 'entrypoint' | 'env'>;
};

/** The fields of `T` that have a value. */
type Defined<T> = { [K in keyof T]?: Exclude<T[K], undefined> };
/** The entries of `fields` whose value is defined. */
const defined = <T extends object>(fields: T): Defined<T> => {
  const kept = Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined));
  return kept as Defined<T>;
};

/** Whether the project is a web app: `index.html` at its root, which Vite builds for the browser. */
export const servesWebApp = (root: string): boolean => existsSync(join(root, 'index.html'));

/** The icons a web app's `public/` may hold, in the order the default prefers them. */
const ICON_FILES = ['favicon.svg', 'favicon.png', 'favicon.ico'];

/** The service's icon: the options', else a web app's favicon in `public/`, else none. */
const serviceIcon = (root: string, icon: string | false | undefined): string | undefined => {
  if (icon !== undefined) {
    return icon || undefined;
  }
  if (!servesWebApp(root)) {
    return undefined;
  }
  const file = ICON_FILES.find((name) => existsSync(join(root, 'public', name)));
  return file && `/${file}`;
};

/**
 * The web app's OAuth client redirect paths, or undefined when it publishes no client metadata: the Worker
 * names each at the origin a request reached, since no build knows a Worker Preview's URL.
 */
const oauthClientPaths = (root: string, discovery: NubeOptions['discovery']) => {
  const setting = discovery?.oauthClient ?? true;
  if (setting === false || !servesWebApp(root)) {
    return undefined;
  }
  return setting === true ? ['/callback'] : setting.redirectPaths;
};

/** A path and everything below it, as `assets.runWorkerFirst` names them: `/api/*` does not match `/api`. */
const below = (path: string): string[] => [path, `${path}/*`];

/** Whether a path or a pattern lies below a folder. */
const isBelow = (path: string, folder: string): boolean => path.startsWith(`${folder}/`);

/** The most patterns Cloudflare takes in `assets.runWorkerFirst`. */
const MAX_WORKER_FIRST = 100;

/**
 * The paths of a web app's origin that reach the Worker before its static assets: the API and everything
 * below its base path, the liveness path, OAuth discovery, MCP and each route outside a version.
 */
export const workerFirstPaths = (
  http: { basePath: string; healthPath: string },
  served: { mcp: boolean; plainRoutes: readonly string[]; oauthClient?: boolean },
): string[] => {
  // Cloudflare refuses a pattern that another one covers, as `/api/*` does every path below the API's.
  // A route with a parameter, `/webhooks/{provider}`, takes what lies below its fixed part: `/webhooks/*`.
  const parents = served.plainRoutes
    .filter((path) => path.includes('{'))
    .map((path) => path.split('/{')[0] ?? '');
  const single = [
    http.healthPath,
    ...(served.oauthClient ? [CLIENT_METADATA_PATH] : []),
    ...served.plainRoutes.filter((path) => !path.includes('{')),
    ...parents.map((parent) => `${parent}/*`),
  ].filter(
    (path) =>
      !isBelow(path, http.basePath) &&
      !parents.some((parent) => isBelow(path, parent) && path !== `${parent}/*`),
  );
  const paths = [
    ...new Set([
      ...below(http.basePath),
      ...below('/.well-known'),
      ...(served.mcp ? below('/mcp') : []),
      ...single,
    ]),
  ];
  if (paths.length > MAX_WORKER_FIRST) {
    throw new TypeError(
      `A web app's Worker answers at most ${MAX_WORKER_FIRST} paths before its static assets, and routes/ declares ${served.plainRoutes.length} outside a version: move them below one path, or set assets.runWorkerFirst.`,
    );
  }
  return paths;
};

/** The project's package.json, or an empty one. */
const readManifest = (root: string): Record<string, unknown> => {
  const path = join(root, 'package.json');
  const manifest: unknown = existsSync(path) ? JSON.parse(readFileSync(path, 'utf-8')) : {};
  return isRecord(manifest) ? manifest : {};
};

/** Whether the project depends on `pg`, and not only for its scripts. */
const usesPostgres = (root: string): boolean => {
  const { dependencies } = readManifest(root);
  return isRecord(dependencies) && Object.hasOwn(dependencies, 'pg');
};

/**
 * Whether the Worker logs the messages of its errors. Refused when its logs also leave Cloudflare, since a
 * message may hold personal data.
 */
const showsMessages = ({ errorMessages = 'withheld', ...worker }: NubeOptions): boolean => {
  if (errorMessages !== 'withheld' && errorMessages !== 'logged') {
    throw new TypeError("errorMessages takes 'withheld' or 'logged'.");
  }
  const leaves = [
    ...(worker.observability?.logs?.destinations?.length ? ['observability.logs.destinations'] : []),
    ...(worker.logpush ? ['logpush'] : []),
    ...(worker.tailConsumers?.length ? ['tailConsumers'] : []),
    ...(worker.experimental?.streamingTailConsumers?.length ? ['experimental.streamingTailConsumers'] : []),
  ];
  if (errorMessages === 'logged' && leaves.length > 0) {
    throw new TypeError(
      `errorMessages: 'logged' puts what may be personal data in the logs, and ${leaves.join(', ')} sends them elsewhere. Leave one of them out.`,
    );
  }
  return errorMessages === 'logged';
};

/** The service's name and version: the options', else the package's, its name without a scope. */
const identity = (root: string, options: NubeOptions): { name: string; version: string } => {
  const { name: packageName, version: packageVersion } = readManifest(root);
  const name =
    options.name ?? (typeof packageName === 'string' ? packageName.replace(/^@[^\/]+\//v, '') : undefined);
  if (name === undefined || !isKebabCase(name, SERVICE_NAME)) {
    throw new TypeError(
      'Name the service with name in nube.config.ts, or in package.json: lowercase letters, digits and single hyphens.',
    );
  }
  return {
    name,
    version: options.version ?? (typeof packageVersion === 'string' ? packageVersion : '0.0.0'),
  };
};

/** The development token's policy: `DEVELOPMENT_TOKEN` unless the options name another or refuse it. */
export const developmentToken = (options: NubeOptions): TokenDevelopment | undefined => {
  const development = options.tokens?.development;
  return development === false ? undefined : { binding: 'DEVELOPMENT_TOKEN', ...development };
};

/**
 * The Worker's bindings in a phase: the declared ones and, under `vp dev` alone, the development token, whose
 * name no declared binding can take.
 */
const workerEnv = (options: NubeOptions, phase: Phase): Record<string, unknown> => {
  const stated = Object.entries(options.env ?? {}).filter(([, binding]) => binding);
  const declared = Object.fromEntries(stated);
  const development = developmentToken(options);
  if (development && Object.hasOwn(declared, development.binding)) {
    throw new TypeError(
      `${development.binding} is the development token: Nube declares it under vp dev alone, so no deployed Worker carries it.`,
    );
  }
  const env = {
    ...declared,
    ...(development && phase === 'development' ? { [development.binding]: bindings.secret() } : {}),
  };
  return env;
};

/** The binding of the meter's queue, which Nube declares for `meter: { queue: true }`. */
const USAGE_BINDING = 'NUBE_USAGE';

/**
 * The queue the meter delivers through, `<name>-usage`, when the options ask for one and the environment is
 * production's: an environment apart sends after the response.
 */
const usageQueue = (
  options: NubeOptions,
  name: string,
  environment: Environment,
): { binding: string; name: string } | undefined => {
  const { meter } = options;
  if (meter === undefined) {
    return undefined;
  }
  const stated = Object.keys(meter).filter((key) => key !== 'queue');
  if (stated.length > 0 || (meter.queue !== undefined && typeof meter.queue !== 'boolean')) {
    throw new TypeError(
      `meter in nube.config.ts takes only queue: true. meter.ts lists the features and sends usage after the response; remove ${stated.join(', ') || 'queue'}.`,
    );
  }
  if (meter.queue !== true || environment.apart) {
    return undefined;
  }
  const queue = `${name}-usage`;
  if (queue.length > 59) {
    throw new TypeError(
      `meter.queue: the queue ${queue}-dlq would be longer than the 63 characters a queue's name takes.`,
    );
  }
  return { binding: USAGE_BINDING, name: queue };
};

/** The binding Nube declares itself: the meter's queue, when the options ask for one. */
const nubeBindings = (
  root: string,
  options: NubeOptions,
  environment: Environment,
): Record<string, unknown> => {
  const { name } = identity(root, options);
  const queue = usageQueue(options, name, environment);
  if (!queue) {
    return {};
  }
  if (options.env && Object.hasOwn(options.env, queue.binding)) {
    throw new TypeError(`${queue.binding} is Nube's own binding: remove it from env.`);
  }
  return { [queue.binding]: bindings.queue({ name: queue.name }) };
};

/** Where the Worker serves the API and its liveness check. */
const servedPaths = ({ http }: NubeOptions) => ({
  basePath: http?.basePath ?? '/api',
  healthPath: http?.healthPath ?? '/health',
});

/**
 * The Worker's HTTP options: its paths, who may call it from a browser and which discovery documents it
 * serves.
 */
const workerHttp = (root: string, options: NubeOptions): ProjectOptions['worker']['http'] => {
  const { cors, audiences = [] } = options.http ?? {};
  const redirectPaths = oauthClientPaths(root, options.discovery);
  const { serverCard = true, llmsTxt = true } = options.discovery ?? {};
  const discovery = { ...(serverCard ? {} : { serverCard }), ...(llmsTxt ? {} : { llmsTxt }) };
  return {
    ...servedPaths(options),
    ...(cors ? { cors } : {}),
    ...(audiences.length > 0 ? { audiences } : {}),
    ...(redirectPaths ? { oauthClient: { redirectPaths } } : {}),
    ...(Object.keys(discovery).length > 0 ? { discovery } : {}),
  };
};

/**
 * What the generated modules carry in a phase: the application this file configures, with the development
 * token's policy under `vp dev` alone, the Worker's HTTP paths and whether it is a web app.
 */
export const projectOptions = (
  root: string,
  stated: NubeOptions,
  phase: Phase = 'production',
  environment: string = phase,
): ProjectOptions => {
  const { name } = identity(root, stated);
  const built = { root, service: name, phase };
  const resolved = resolveEnvironment(withFileBindings(built, stated, environment), environment, name);
  const { options } = resolved;
  const { version } = identity(root, options);
  const queue = usageQueue(options, name, resolved);
  const own = nubeBindings(root, options, resolved);
  const development = developmentToken(options);
  const icon = serviceIcon(root, options.icon);
  const prepared: ProjectOptions = {
    application: {
      name,
      namespace: options.namespace ?? name,
      title: options.title ?? name,
      ...defined({
        externalScopes: options.externalScopes,
        description: options.description,
        icon,
        groups: options.groups,
        resourceNames: options.resourceNames,
        problemTypes: options.problemTypes,
        maxBodyBytes: options.maxBodyBytes,
        maxOutputBytes: options.maxOutputBytes,
        rateLimit: options.rateLimit,
        mcp: options.mcp,
      }),
      version,
      origin: options.origin,
      // Whether a Worker names the origin each request reached: a Preview, a workers.dev host and `vp dev`. A deployed
      // Worker keeps its own, so a Service Binding's caller cannot choose the audience.
      ...(namesRequestOrigin(phase, resolved) ? { requestOrigin: true } : {}),
      // The MCP audience is `<origin>/mcp` at the origin `requestOrigin` decides, read on each request.
      tokens: defined({
        // An empty value, such as an unset variable of the build, states nothing.
        issuer: options.tokens?.issuer || undefined,
        machine: options.tokens?.machine,
        jwksUri: options.tokens?.jwksUri || undefined,
        authorizationUrl: options.tokens?.authorizationUrl || undefined,
        tokenUrl: options.tokens?.tokenUrl || undefined,
        development: phase === 'development' ? development : undefined,
      }),
      ...(queue ? { meter: { queue } } : {}),
    },
    worker: {
      http: workerHttp(root, options),
      webApp: servesWebApp(root),
      ownExports: ownExports(built, options, resolved),
      ...(usesPostgres(root) ? { postgres: true } : {}),
      ...(showsMessages(options) ? { showsMessages: true } : {}),
      queues: {
        bound: Object.fromEntries(boundQueues(built, stated)),
        named: (file) => consumedQueue(name, file, resolved),
      },
    },
    env: {
      production: { ...workerEnv(options, 'production'), ...own },
      development: { ...workerEnv(options, 'development'), ...own },
    },
  };
  return prepared;
};

/**
 * Where a deployment is served unless the options say it: a Preview at its own URLs, an environment at its
 * `workers.dev` subdomain, and production at its origin.
 */
const hosting = (
  options: NubeOptions,
  worker: Omit<WorkerConfig, 'name' | 'entrypoint' | 'env'>,
  environment: Environment,
  declaresPreviews: boolean,
) => {
  if (isPreview(environment)) {
    return { workersDev: false, previewUrls: true };
  }
  if (environment.apart && !environment.ownOrigin) {
    return { workersDev: true, previewUrls: false };
  }
  const { hostname } = new URL(options.origin);
  const onWorkersDev = hostname.endsWith('.workers.dev');
  const routed = worker.domains !== undefined || worker.triggers?.some(({ type }) => type === 'fetch');
  return {
    workersDev: onWorkersDev,
    previewUrls: declaresPreviews && !environment.apart,
    ...(onWorkersDev || routed ? {} : { domains: [hostname] }),
  };
};

/**
 * Whether a phase and environment name the origin each request reached instead of the configured one: `vp
 * dev`, and an environment apart without an origin of its own, which the `preview` environment never states.
 */
const namesRequestOrigin = (phase: Phase, environment: Environment): boolean =>
  phase === 'development' || (environment.apart && !environment.ownOrigin);

/**
 * The Worker an environment deploys to: the service's own for `preview`, and `<name>-<environment>` for any
 * other.
 */
const workerName = (root: string, options: NubeOptions, environment: Environment): string => {
  const { name } = identity(root, options);
  if (!environment.apart || environment.name === PREVIEWS) {
    return name;
  }
  const own = `${name}-${environment.name}`;
  if (!isKebabCase(own, SERVICE_NAME)) {
    throw new TypeError(
      `environments.${environment.name}: its Worker would be ${own}, longer than the 63 characters a Worker's name takes.`,
    );
  }
  return own;
};

/**
 * The bindings as they are deployed: one to the Worker's own exports names the Worker of its environment, and
 * a Worker Preview states only those it shares with production, since it reads its own from `exports`.
 */
const deployedBindings = (
  env: Record<string, unknown>,
  service: string,
  worker: string,
  environment: Environment,
): Record<string, unknown> => {
  const deployed = Object.entries(env)
    .filter((entry) => !readsOwnExport(entry, service, environment))
    .map(
      ([key, binding]) =>
        [key, reachesOwnExport(binding, service) ? { ...(binding as object), worker } : binding] as const,
    );
  return Object.fromEntries(deployed);
};

/** What prepare found that the Worker's configuration follows: its triggers and what it answers itself. */
export interface DiscoveredWorker {
  /** Each cron module and the schedule it states as a literal. */
  crons: readonly { file: string; cron: string | undefined }[];
  /** The queues the queue modules consume, each with the settings it states as literals. */
  queues: readonly { name: string; consumer: QueueConsumer }[];
  /** The addresses the email modules are named after. */
  email?: readonly string[];
  /** Each Workflow module and the schedule it states as a literal. */
  workflows?: readonly { name: string; cron: string | undefined }[];
  /** Whether the project has `meter.ts`, whose usage the Worker consumes from the meter's queue. */
  meter?: boolean;
  /** Whether the Worker serves MCP at `/mcp`. */
  mcp: boolean;
  /** The paths of the routes outside a version. */
  plainRoutes: readonly string[];
}

/** The Container applications of this environment's Worker: the options' own, or none. */
export const containerConfigs = (
  root: string,
  stated: NubeOptions,
  environmentName: string,
): ContainerConfig[] => {
  const { name } = identity(root, stated);
  return resolveEnvironment(stated, environmentName, name).options.containers ?? [];
};

/**
 * The triggers of an environment's Worker. One apart from production runs only its own, or it would take
 * production's messages.
 */
const workerTriggers = (
  stated: NonNullable<WorkerConfig['triggers']>,
  { crons, queues, email = [] }: Pick<DiscoveredWorker, 'crons' | 'queues' | 'email'>,
  usage: string | undefined,
  environment: Environment,
): NonNullable<WorkerConfig['triggers']> => {
  // The options' own trigger for a queue (its batch size, its dead letter queue) or a schedule is kept as it is.
  const subscribed = new Set(stated.flatMap((trigger) => (trigger.type === 'queue' ? [trigger.name] : [])));
  const declared = new Set(
    stated.flatMap((trigger) => (trigger.type === 'scheduled' ? [trigger.schedule] : [])),
  );
  const schedules = crons.map(({ file, cron }) => {
    if (cron === undefined) {
      throw new TypeError(`${file}: export the schedule it runs on, export const cron = '0 8 * * *'.`);
    }
    return cron;
  });
  if (usage !== undefined && queues.some(({ name }) => name === usage)) {
    throw new TypeError(`queues/${usage} and the meter both consume the queue ${usage}: keep one of them.`);
  }
  // The meter's queue, when meter.ts meters through one: batches of a provider's largest size, retried for about
  // ten minutes, then kept in a dead letter queue a job can send again.
  const metering =
    usage === undefined || subscribed.has(usage)
      ? []
      : [
          triggers.queue({
            name: usage,
            deadLetterQueue: `${usage}-dlq`,
            maxBatchSize: 100,
            maxRetries: 10,
            retryDelay: 60,
          }),
        ];
  if (isPreview(environment)) {
    return [...stated, ...metering];
  }
  const consumers = queues
    .filter(({ name }) => !subscribed.has(name))
    .map(({ name, consumer }) => triggers.queue({ name, ...consumer }));
  // A schedule and an address belong to production alone; an environment apart consumes queues of its own.
  if (environment.apart) {
    return [...stated, ...consumers, ...metering];
  }
  // One trigger per schedule, whose events run every cron module that states it.
  const scheduled = [...new Set(schedules)]
    .filter((schedule) => !declared.has(schedule))
    .map((schedule) => triggers.scheduled({ schedule }));
  const routesEmail = email.length > 0 && !stated.some(({ type }) => type === 'email');
  const received = routesEmail ? [triggers.email({ addresses: [...email] })] : [];
  return [...stated, ...scheduled, ...consumers, ...received, ...metering];
};

/** A web app's build as static assets Cloudflare serves, the Worker answering first only the paths it owns. */
const webAppAssets = (
  root: string,
  options: NubeOptions,
  stated: WorkerConfig['assets'],
  { mcp, plainRoutes }: Pick<DiscoveredWorker, 'mcp' | 'plainRoutes'>,
): Pick<WorkerConfig, 'assets'> => {
  if (!servesWebApp(root)) {
    return {};
  }
  const oauthClient = oauthClientPaths(root, options.discovery) !== undefined;
  // A list the project states replaces this one, so its length is the project's to keep.
  const owned =
    stated?.runWorkerFirst === undefined
      ? { runWorkerFirst: workerFirstPaths(servedPaths(options), { mcp, plainRoutes, oauthClient }) }
      : {};
  return { assets: { notFoundHandling: 'single-page-application', ...owned, ...stated } };
};

/** The day `Temporal` became Cloudflare's default: a Worker of an earlier one asks for it by its flag. */
const TEMPORAL_DATE = '2026-12-01';
const compatibilityFlags = (stated: readonly string[] = [], date = ''): string[] => [
  ...new Set(['nodejs_compat', ...(date < TEMPORAL_DATE ? ['temporal'] : []), ...stated]),
];

/** The Worker Cloudflare's plugin builds, from the options and the generated entry. */
export const workerConfig = (
  root: string,
  stated: NubeOptions,
  discovered: DiscoveredWorker,
  built: { phase?: Phase; environment?: string } = {},
): WorkerConfig => {
  const { phase = 'production' } = built;
  const service = identity(root, stated).name;
  const project = { root, service, phase };
  const { environment: named = phase } = built;
  const environment = resolveEnvironment(withFileBindings(project, stated, named), named, service);
  const { options } = environment;
  const worker = workerSettings(options);
  const name = workerName(root, options, environment);
  const usage = discovered.meter ? usageQueue(options, service, environment)?.name : undefined;
  const config: WorkerConfig = {
    ...hosting(options, worker, environment, Object.hasOwn(stated.environments ?? {}, PREVIEWS)),
    ...worker,
    observability: observability(worker.observability),
    name,
    compatibilityFlags: compatibilityFlags(worker.compatibilityFlags, environment.options.compatibilityDate),
    entrypoint: './.nube/entry.ts',
    ...webAppAssets(root, options, worker.assets, discovered),
    env: {
      ...deployedBindings(workerEnv(options, phase), service, name, environment),
      ...nubeBindings(root, options, environment),
    } as NonNullable<WorkerConfig['env']>,
    triggers: workerTriggers(worker.triggers ?? [], discovered, usage, environment),
    ...workerExports(project, environment, worker.exports, {
      worker: name,
      files: discovered.workflows ?? [],
    }),
  };
  return config;
};

/** The Worker and Containers that belong to the selected environment. */
export const selectDeployment = (
  root: string,
  options: NubeOptions,
  discovered: DiscoveredWorker,
  built: { phase: Phase; environment: string },
) => ({
  worker: workerConfig(root, options, discovered, built),
  containers: containerConfigs(root, options, built.environment),
});
