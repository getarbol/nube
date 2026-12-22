/**
 * The `environments` of `nube.config.ts`: what each one changes over the shared options, by the Vite
 * mode that builds it. Production and development only override.
 */
import { isKebabCase, isRecord } from '../core/internal/checks';
import type { EnvironmentOptions, NubeOptions, Phase } from './options';

/** An environment's name: lowercase letters, digits and single hyphens, 2 to 24 characters. */
const ENVIRONMENT_NAME = { min: 2, max: 24 };

/** The environment that is the Worker's previews: it keeps the Worker's name and answers at preview URLs. */
export const PREVIEWS = 'preview';

/** Whether an environment is the Worker's previews. */
export const isPreview = ({ name, apart }: Pick<Environment, 'name' | 'apart'>): boolean =>
  apart && name === PREVIEWS;

/** What an environment never states: they are the service's own, the same wherever it runs. */
const SHARED_ALONE = ['name', 'namespace', 'environments'] as const;

/**
 * The kinds of binding that name no data of production's, which an environment apart inherits as they are. Any
 * other, and any kind Cloudflare adds, is refused until the environment states its own.
 */
const INHERITED: ReadonlySet<string> = new Set([
  'ai',
  'analytics-sql',
  'assets',
  'browser',
  'federated-credential',
  'flagship',
  'images',
  'json',
  'logfwdr',
  'media',
  'mtls-certificate',
  'oidc-token',
  'otlp',
  'rate-limit',
  'realtime-kit',
  'secret',
  'secrets-store-secret',
  'send-email',
  'stream',
  'text',
  'version-metadata',
  'worker-loader',
]);

/** The stores a deployment creates for each Worker when the binding names none. */
const CREATED: ReadonlySet<string> = new Set(['d1', 'kv', 'r2']);

/** Whether a binding reaches a class or an entrypoint this service's own Worker exports. */
export const reachesOwnExport = (binding: unknown, service: string): boolean => {
  const kind = bindingKind(binding);
  const own =
    (kind === 'durable-object' || kind === 'worker') && isRecord(binding) && binding.worker === service;
  return own;
};

/** Why an environment apart may not inherit a shared binding, or undefined when it may. */
const productionOwns = (binding: unknown, service: string): string | undefined => {
  const kind = bindingKind(binding);
  // The environment's Worker exports the same classes, and reaches its own.
  if (kind === undefined || INHERITED.has(kind) || reachesOwnExport(binding, service)) {
    return undefined;
  }
  const { id, name, exportName } = binding as { id?: unknown; name?: unknown; exportName?: unknown };
  if (CREATED.has(kind) && id === undefined && name === undefined) {
    return undefined;
  }
  if (kind === 'queue') {
    return "the shared queue, whose messages production's Worker consumes";
  }
  if (kind === 'worker') {
    // Another Worker's HTTP API verifies the caller's token, whose audience is one environment's; its
    // entrypoints take whoever calls them.
    return exportName === undefined
      ? undefined
      : `the shared entrypoint ${String(exportName)}, which no token guards and acts on production`;
  }
  if (kind === 'd1' || kind === 'kv' || kind === 'hyperdrive') {
    return `the shared ${kind} store, which holds production's data`;
  }
  return `the shared ${kind} binding, which reaches production's`;
};

/** The options an environment builds with, and how it stands beside production. */
export interface Environment {
  /** The environment's name: `production`, `development`, or the Vite mode of the build. */
  name: string;
  /** The shared options with the environment's own over them, `environments` left out. */
  options: NubeOptions;
  /**
   * Whether the configuration declares it as an environment apart from production: any declared one but
   * `production` and `development`.
   */
  apart: boolean;
  /** Whether an environment apart other than `preview` states an origin of its own, which it is served at. */
  ownOrigin: boolean;
}

/**
 * The environment a command builds: `development` under `vp dev`, whatever its mode, and otherwise the Vite
 * mode, which is `production` unless the build names another (`vp build --mode preview`).
 */
export const environmentName = (phase: Phase, mode: string | undefined): string =>
  phase === 'development' ? 'development' : mode || 'production';

/** A binding as `cf/config` states it: a plain object whose `type` names its kind. */
const bindingKind = (binding: unknown): string | undefined =>
  isRecord(binding) && typeof binding.type === 'string' ? binding.type : undefined;

/**
 * The bindings of an environment apart: its own, and of the shared ones it leaves alone, an R2 bucket under
 * the environment's name (`notes-documents-preview`) and every other binding as it is.
 */
const bindingsApart = (
  sharedEnv: NubeOptions['env'],
  own: NubeOptions['env'],
  environment: string,
  service: string
): NubeOptions['env'] => {
  const inherited = Object.entries(sharedEnv ?? {}).filter(([key]) => !Object.hasOwn(own ?? {}, key));
  const kept = inherited.map(([key, binding]): [string, unknown] => {
    const r2 = binding as Record<string, unknown>;
    if (bindingKind(r2) === 'r2' && typeof r2.name === 'string') {
      return [key, { ...r2, name: `${r2.name}-${environment}` }];
    }
    const owned = productionOwns(binding, service);
    if (owned !== undefined) {
      throw new TypeError(
        `environments.${environment}: ${key} is ${owned}. Declare the environment's own ${key} in environments.${environment}.env, or ${key}: false to leave it out.`
      );
    }
    return [key, binding];
  });
  const keptBindings = Object.fromEntries(kept);
  return { ...keptBindings, ...own } as NubeOptions['env'];
};

/** Refuses an environment whose name no build could take, and an origin stated for the Previews. */
const checkEnvironments = (environments: NonNullable<NubeOptions['environments']>): void => {
  for (const declared of Object.keys(environments)) {
    if (!isKebabCase(declared, ENVIRONMENT_NAME)) {
      throw new TypeError(
        `environments.${declared}: name an environment in lowercase letters, digits and single hyphens, such as preview or staging.`
      );
    }
  }
  // Every Preview has a URL of its own that no build knows, and names the origin each request reached: an origin
  // stated for them would name none of them, only change what OpenAPI and the meter's events say production is.
  const previews: unknown = environments[PREVIEWS];
  if (isRecord(previews) && previews.origin !== undefined) {
    throw new TypeError(
      `environments.${PREVIEWS}.origin: a Preview names the origin each request reached, since no build knows its URL. Remove origin; production's stays the service's.`
    );
  }
};

/** What an environment changes, refused when it is no object or states what is the service's own. */
const checkStated = (name: string, stated: EnvironmentOptions): void => {
  if (typeof stated !== 'object' || stated === null) {
    throw new TypeError(`environments.${name} states what the environment changes: an object of options.`);
  }
  for (const fixed of SHARED_ALONE) {
    if (fixed in stated) {
      throw new TypeError(
        `environments.${name}.${fixed}: the service keeps its name and its namespace in every environment.`
      );
    }
  }
};

/** The token policy of an environment: the shared one with its own over it. */
const environmentTokens = (stated: NubeOptions, own: EnvironmentOptions, apart: boolean) => {
  if (!stated.tokens && !own.tokens) {
    return {};
  }
  const tokens = { ...stated.tokens, ...own.tokens };
  // A machine audience can be shared across hosts. Each isolated environment must opt in.
  if (apart && !own.tokens?.machine) {
    delete tokens.machine;
  }
  return { tokens };
};

/**
 * The options an environment apart inherits. Production's addresses and triggers stay production's: its domains,
 * its routes, its cron schedules, its email addresses and the triggers it states. An environment apart states its own.
 */
const inheritedOptions = (stated: NubeOptions): NubeOptions => {
  const {
    domains: _domains,
    workersDev: _workersDev,
    previewUrls: _previewUrls,
    triggers: _triggers,
    ...inherited
  } = stated;
  return inherited;
};

/** The options a build of `name` follows, for the Worker production deploys as `service`. */
export const resolveEnvironment = (options: NubeOptions, name: string, service: string): Environment => {
  const { environments = {}, ...sharedOptions } = options;
  checkEnvironments(environments);
  const apart = name !== 'production' && name !== 'development';
  const own = Object.hasOwn(environments, name) ? environments[name] : undefined;
  if (own === undefined && apart) {
    throw new TypeError(
      `Unknown environment "${name}". Declare environments.${name} in nube.config.ts or use --mode production.`
    );
  }
  if (own === undefined) {
    return { name, options: sharedOptions, apart: false, ownOrigin: false };
  }
  checkStated(name, own);
  const env = apart
    ? bindingsApart(sharedOptions.env, own.env, name, service)
    : { ...sharedOptions.env, ...own.env };
  const merged: NubeOptions = {
    ...(apart ? inheritedOptions(sharedOptions) : sharedOptions),
    ...own,
    env,
    ...environmentTokens(sharedOptions, own, apart),
  };
  return { name, options: merged, apart, ownOrigin: apart && own.origin !== undefined };
};
