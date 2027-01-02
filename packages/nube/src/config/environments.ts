/**
 * The `environments` of `nube.config.ts`: what each one changes over the shared options, by the Vite mode
 * that builds it. Production and development only override.
 */
import { bindings } from 'cf/config';

import { isKebabCase, isRecord, refuse } from '../core/internal/checks';
import { isDay } from '../core/internal/clock';
import type { EnvironmentOptions, NubeOptions, Phase } from './options';

/** An environment's name: lowercase letters, digits and single hyphens, 2 to 24 characters. */
const ENVIRONMENT_NAME = { min: 2, max: 24 };

/** The environment that is the Worker's previews: it keeps the Worker's name and answers at preview URLs. */
export const PREVIEWS = 'preview';

/** Whether an environment is the Worker's previews. */
export const isPreview = ({ name, apart }: Pick<Environment, 'name' | 'apart'>): boolean =>
  apart && name === PREVIEWS;

/**
 * The Worker an environment deploys to: the service's own for `preview`, and `<name>-<environment>` for any
 * other apart from production.
 */
export const nameDeployed = (
  service: string,
  { name, apart }: Pick<Environment, 'name' | 'apart'>,
): string => (apart && name !== PREVIEWS ? `${service}-${name}` : service);

/** Whether an environment stands apart from production: any but `production` and `development`. */
export const standsApart = (name: string): boolean => name !== 'production' && name !== 'development';

/** What the options declare of an environment, or nothing when they name no such one. */
export const statedEnvironment = (
  { environments = {} }: NubeOptions,
  name: string,
): EnvironmentOptions | undefined => (Object.hasOwn(environments, name) ? environments[name] : undefined);

/** What an environment never states: they are the service's own, the same wherever it runs. */
const SHARED_ALONE = ['name', 'namespace', 'environments'] as const;

/**
 * The kinds of binding that name nothing of production's, so another environment inherits them. Any other,
 * and any that Cloudflare adds, is refused until the environment states its own.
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
  'oidc-token',
  'otlp',
  'rate-limit',
  'realtime-kit',
  'secret',
  'send-email',
  'stream',
  'text',
  'version-metadata',
  'worker-loader',
]);

/**
 * The stores `cf deploy` creates for each Worker when the binding names none, each with the field that names
 * one.
 */
const CREATED: ReadonlyMap<string, 'id' | 'name'> = new Map([
  ['d1', 'id'],
  ['kv', 'id'],
  ['r2', 'name'],
]);

/**
 * The kinds that carry one credential, whichever environment binds them: a Preview that inherits one acts as
 * production does. https://developers.cloudflare.com/workers/previews/resources/
 */
const CREDENTIALS: Readonly<Record<string, string>> = {
  'mtls-certificate': "the shared client certificate, which production's Worker is known by",
  'secrets-store-secret': "a shared secret of the account's Secrets Store, with the value production reads",
};

/** Whether a binding reaches a class or an entrypoint this service's own Worker exports. */
export const reachesOwnExport = (binding: unknown, service: string): boolean =>
  isRecord(binding) &&
  (binding.type === 'durable-object' || binding.type === 'worker') &&
  binding.worker === service;

/** Why an environment apart may not inherit a shared binding, or undefined when it may. */
const productionOwns = (binding: unknown, service: string): string | undefined => {
  const kind = bindingKind(binding);
  // The environment's Worker exports the same classes, and reaches its own.
  if (kind === undefined || INHERITED.has(kind) || reachesOwnExport(binding, service)) {
    return undefined;
  }
  const { id, name, exportName } = binding as { id?: unknown; name?: unknown; exportName?: string };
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
      : `the shared entrypoint ${exportName}, which no token guards and acts on production`;
  }
  if (kind === 'd1' || kind === 'kv' || kind === 'hyperdrive') {
    return `the shared ${kind} store, which holds production's data`;
  }
  return CREDENTIALS[kind] ?? `the shared ${kind} binding, which reaches production's`;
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
  /** The bindings the environment states itself, over the shared ones. */
  ownBindings: ReadonlySet<string>;
}

/**
 * Whether a Worker Preview reads a binding from its own `exports`: one to a class of its Worker, unless the
 * environment states it, which shares production's on purpose as with any other store.
 */
export const readsOwnExport = (
  [key, binding]: readonly [string, unknown],
  service: string,
  environment: Environment,
): boolean =>
  isPreview(environment) && reachesOwnExport(binding, service) && !environment.ownBindings.has(key);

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
 * The options with the secrets they name of the account's Secrets Store among their bindings, each under its
 * own name.
 */
const withStoredSecrets = <Stated extends EnvironmentOptions>({
  secretsStore,
  ...options
}: Stated): Omit<Stated, 'secretsStore'> => {
  if (!secretsStore) {
    return options;
  }
  const { id: storeId, secrets } = secretsStore;
  const { env = {} } = options;
  const taken = secrets.find((name) => Object.hasOwn(env, name));
  refuse(
    taken !== undefined,
    `${taken} is in env and in secretsStore.secrets of nube.config.ts: keep one of them.`,
  );
  const stored = Object.fromEntries(
    secrets.map((secretName) => [secretName, bindings.secretsStoreSecret({ storeId, secretName })]),
  );
  return { ...options, env: { ...env, ...stored } };
};

/** An R2 bucket the shared bindings name: production's, which an environment apart names for itself. */
const isNamedBucket = (binding: unknown): binding is { name: string } =>
  bindingKind(binding) === 'r2' && typeof (binding as { name?: unknown }).name === 'string';

/**
 * Why a Preview cannot have each store that names none: `cf previews deploy` creates no store, and leaves the
 * binding out without a word (cf 1.3.0, 2026-12-27).
 * https://developers.cloudflare.com/workers/previews/resources/
 */
const unnamedStores = (env: Readonly<Record<string, unknown>>): string[] =>
  Object.entries(env).flatMap(([key, binding]) => {
    const kind = bindingKind(binding) ?? '';
    const field = CREATED.get(kind);
    return field === undefined || (binding as Record<string, unknown>)[field] !== undefined
      ? []
      : [
          `environments.${PREVIEWS}: ${key} is a ${kind} store with no ${field}, and a Preview would run without it: only cf deploy creates a store. Declare ${key} in environments.${PREVIEWS}.env with the ${field} of one for Previews, or ${key}: false to leave it out.`,
        ];
  });

/**
 * The bindings of an environment apart: its own, and of the shared ones it leaves alone, an R2 bucket under
 * the environment's name (`notes-documents-preview`) and every other binding as it is.
 */
const bindingsApart = (
  sharedEnv: NubeOptions['env'],
  own: NubeOptions['env'],
  environment: string,
  service: string,
): NubeOptions['env'] => {
  const inherited = Object.entries(sharedEnv ?? {}).filter(([key]) => !Object.hasOwn(own ?? {}, key));
  const refused = inherited.flatMap(([key, binding]) => {
    const owned = isNamedBucket(binding) ? undefined : productionOwns(binding, service);
    return owned === undefined
      ? []
      : [
          `environments.${environment}: ${key} is ${owned}. Declare the environment's own ${key} in environments.${environment}.env, this same binding to share production's on purpose, or ${key}: false to leave it out.`,
        ];
  });
  const kept = inherited.map(([key, binding]): [string, unknown] => [
    key,
    isNamedBucket(binding) ? { ...binding, name: `${binding.name}-${environment}` } : binding,
  ]);
  const env = { ...Object.fromEntries(kept), ...own };
  const faults = [...refused, ...(environment === PREVIEWS ? unnamedStores(env) : [])];
  refuse(faults.length > 0, faults.join('\n'));
  return env as NubeOptions['env'];
};

/** Refuses an environment whose name no build could take, and an origin stated for the Previews. */
const checkEnvironments = (environments: NonNullable<NubeOptions['environments']>): void => {
  for (const declared of Object.keys(environments)) {
    refuse(
      !isKebabCase(declared, ENVIRONMENT_NAME),
      `environments.${declared}: name an environment in lowercase letters, digits and single hyphens, such as preview or staging.`,
    );
  }
  // Each Preview names the origin its request reached: no build knows its URL, so one stated for them would name none.
  const previews: unknown = environments[PREVIEWS];
  refuse(
    isRecord(previews) && previews.origin !== undefined,
    `environments.${PREVIEWS}.origin: a Preview names the origin each request reached, since no build knows its URL. Remove origin; production's stays the service's.`,
  );
};

/** What an environment changes, refused when it is no object or states what is the service's own. */
const checkStated = (name: string, stated: EnvironmentOptions): void => {
  refuse(
    typeof stated !== 'object' || stated === null,
    `environments.${name} states what the environment changes: an object of options.`,
  );
  for (const fixed of SHARED_ALONE) {
    refuse(
      fixed in stated,
      `environments.${name}.${fixed}: the service keeps its name and its namespace in every environment.`,
    );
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
 * The options an environment apart inherits. Production's addresses and triggers stay production's: its
 * domains, its routes, its cron schedules, its email addresses and the triggers it states. An environment
 * apart states its own.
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
  const { environments = {}, ...stated } = options;
  checkEnvironments(environments);
  const apart = standsApart(name);
  const declared = statedEnvironment(options, name);
  refuse(
    declared === undefined && apart,
    `Unknown environment "${name}". Declare environments.${name} in nube.config.ts or use --mode production.`,
  );
  const date = declared?.compatibilityDate ?? stated.compatibilityDate;
  // Cloudflare's own tools build a Worker with any text there.
  refuse(
    !isDay(date),
    `compatibilityDate: "${date}" is no date. Write the year, the month and the day, such as 2026-12-21.`,
  );
  if (declared !== undefined) {
    checkStated(name, declared);
  }
  const own = declared ?? {};
  const ownOptions = withStoredSecrets(own);
  // The secrets an environment names take the place of the shared ones: it reads those alone.
  const { secretsStore: _secretsStore, ...unstored } = stated;
  const sharedOptions = own.secretsStore ? unstored : withStoredSecrets(stated);
  const env = apart
    ? bindingsApart(sharedOptions.env, ownOptions.env, name, service)
    : { ...sharedOptions.env, ...ownOptions.env };
  return {
    name,
    options: {
      ...(apart ? inheritedOptions(sharedOptions) : sharedOptions),
      ...ownOptions,
      env,
      ...environmentTokens(sharedOptions, own, apart),
    },
    apart,
    ownOrigin: apart && own.origin !== undefined,
    ownBindings: new Set(Object.keys(own.env ?? {})),
  };
};
