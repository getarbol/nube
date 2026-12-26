/**
 * Features an organization has turned on: a plan entitlement, a feature flag or an integration it connected.
 * A project names them once in `features.ts` with `defineFeatures`, as an UPPER_SNAKE_CASE enum, and says
 * where the answer comes from with `resolve`. A route lists the features it needs in `requires`; the
 * framework asks `resolve` at most once per request, only when something needs the answer, and refuses a call
 * whose organization lacks one with `FEATURE_NOT_ENABLED`.
 */
import type { RegisteredEnv } from '../application/handler';
import type { Principal } from '../identity/admission';
import type { Claims } from '../identity/principal';
import { refuse, refuseUnknownFields } from '../internal/checks';
import { ANSWER_TIMEOUT_MILLISECONDS, answerTo } from './ask';
import type { AskingCaller } from './ask';

/** A feature's name in code: UPPER_SNAKE_CASE, such as `CALENDAR_SYNC`. */
const FEATURE_NAME = /^[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)*$/;
/** A feature's slug, as the source of the answer names it: `calendar-sync`, `plan:analytics`. */
const FEATURE_SLUG = /^[A-Za-z0-9][\w.:-]{0,63}$/;
/** The fields `defineFeatures` takes. */
const CONFIG_FIELDS: ReadonlySet<string> = new Set(['features', 'resolve']);
/** Where `defineFeatures` keeps the slugs and `resolve`, out of `Object.keys`. */
const DEFINITION = Symbol('nube.features');

/** Marks, in the type alone, an object `defineFeatures` returned. */
declare const definedFeatures: unique symbol;

/** The slug of a feature `features.ts` names, such as `calendar-sync`; any text when the project names none. */
export type FeatureName = NubeRegister extends { features: infer F extends Record<string, string> }
  ? F[keyof F & string]
  : string;

/** What `resolve` receives for one request. */
export interface FeatureResolveContext<E = RegisteredEnv> {
  /** The verified caller: its actor, actor kind, organization and request id. */
  readonly principal: Principal;
  /** The claims of the caller's token, as its issuer signed them; empty when admission kept none. */
  readonly claims: Claims;
  /** The Worker's bindings. */
  readonly env: E;
  /** Every slug `features.ts` declares, for a source that answers one feature at a time. */
  readonly features: readonly string[];
  /** Aborts when the three seconds `resolve` may take are over: pass it to `fetch` to cancel the request. */
  readonly signal: AbortSignal;
}

/**
 * Answers the slugs the caller's organization has enabled, at once or as a promise. A throw, an answer that
 * is not a list of strings or one that takes over three seconds fails the call, never enables a feature.
 */
export type FeatureResolver<E = RegisteredEnv> = (
  context: FeatureResolveContext<E>
) => readonly string[] | Promise<readonly string[]>;

/** What `defineFeatures` takes: the features by name, and where the answer comes from. */
export interface FeatureConfig<F extends Record<string, string>, E = RegisteredEnv> {
  /** Each feature's UPPER_SNAKE_CASE name and its slug: `{ CALENDAR_SYNC: 'calendar-sync' }`. */
  features: F;
  /** Answers the slugs the organization has enabled: `fromClaims`, a flag service or a lookup of your own. */
  resolve: FeatureResolver<E>;
}

/** The definition `defineFeatures` attaches to its enum: every declared slug and `resolve`. */
export interface FeatureDefinition {
  /** Every declared slug, in declaration order. */
  readonly features: readonly string[];
  /** Where the answer comes from. */
  readonly resolve: FeatureResolver<never>;
}

/** The enum `defineFeatures` returns: each name maps to its slug, typed as that literal. */
export type DefinedFeatures<F extends Record<string, string> = Record<string, string>> = Readonly<F> & {
  readonly [definedFeatures]: true;
};

/** What `defineFeatures` reports, as the type of a value, when a feature's name is not UPPER_SNAKE_CASE. */
type UppercaseName = 'Name the feature in UPPER_SNAKE_CASE, such as CALENDAR_SYNC';

/** The `[name, slug]` pairs of `features`, checked. */
const featureEntries = (features: unknown): (readonly [string, string])[] => {
  if (typeof features !== 'object' || features === null || Array.isArray(features)) {
    throw new TypeError(
      "defineFeatures: features maps each name to its slug, such as { CALENDAR_SYNC: 'calendar-sync' }."
    );
  }
  const slugs = new Set<string>();
  const entries = Object.entries(features).map(([name, slug]: [string, unknown]) => {
    refuse(
      !FEATURE_NAME.test(name),
      `defineFeatures: ${name} is not UPPER_SNAKE_CASE; name it like CALENDAR_SYNC.`
    );
    if (typeof slug !== 'string' || !FEATURE_SLUG.test(slug)) {
      throw new TypeError(
        `defineFeatures: ${name} is "${String(slug)}"; a slug is a letter or digit, then up to 63 letters, digits, _, ., : or -, such as calendar-sync.`
      );
    }
    refuse(slugs.has(slug), `defineFeatures: ${name} repeats ${slug}; give each feature its own slug.`);
    slugs.add(slug);
    return [name, slug] as const;
  });
  refuse(!entries.length, "defineFeatures: name at least one feature, such as { ANALYTICS: 'analytics' }.");
  return entries;
};

/**
 * Names the features an organization can have turned on, once, as an enum: `Feature.CALENDAR_SYNC` is
 * `'calendar-sync'`, typed as that literal, and `resolve` says where the answer comes from. A route requires
 * one with `requires: Feature.CALENDAR_SYNC`; a handler asks with `features.has(Feature.ANALYTICS)`.
 *
 * @see [docs/guides/features.md](https://github.com/getarbol/nube/blob/main/docs/guides/features.md)
 * @example
 * export const Feature = defineFeatures({
 *   features: { ANALYTICS: 'analytics', CALENDAR_SYNC: 'calendar-sync' },
 *   resolve: fromClaims,
 * });
 */
export const defineFeatures = <const F extends Record<string, string>, E = RegisteredEnv>(
  config: FeatureConfig<F, E> & {
    /** Each name is UPPER_SNAKE_CASE, as the constant it becomes. */
    features: { readonly [K in keyof F]: K extends Uppercase<K & string> ? F[K] : UppercaseName };
  }
): DefinedFeatures<F> => {
  refuse(typeof config !== 'object' || config === null, 'defineFeatures takes { features, resolve }.');
  refuseUnknownFields('defineFeatures', config, CONFIG_FIELDS);
  const entries = featureEntries(config.features);
  refuse(
    typeof config.resolve !== 'function',
    'defineFeatures: resolve answers the slugs the organization has enabled; give a function, such as fromClaims.'
  );
  const definition: FeatureDefinition = Object.freeze({
    features: Object.freeze(entries.map(([, slug]) => slug)),
    resolve: config.resolve as FeatureResolver<never>,
  });
  const named = Object.fromEntries(entries);
  Object.defineProperty(named, DEFINITION, { value: definition, enumerable: false });
  return Object.freeze(named) as DefinedFeatures<F>;
};

/** The definition an object from `defineFeatures` carries; undefined for any other value. */
export const featureDefinition = (features: unknown): FeatureDefinition | undefined => {
  if (typeof features !== 'object' || features === null) {
    return undefined;
  }
  const definition: unknown = Reflect.get(features, DEFINITION);
  if (typeof definition !== 'object' || definition === null) {
    return undefined;
  }
  return definition as FeatureDefinition;
};

/** The strings of a claim that is a list; none when it is anything else. */
const claimedStrings = (claim: unknown): string[] => {
  if (!Array.isArray(claim)) {
    return [];
  }
  return claim.filter((entry): entry is string => typeof entry === 'string');
};

/** Reads the enabled features from the caller's token. */
export const fromClaims = ({ claims }: Pick<FeatureResolveContext, 'claims'>): readonly string[] => {
  const listed = [...claimedStrings(claims.entitlements), ...claimedStrings(claims.feature_flags)];
  return [...new Set(listed)];
};

/** What a handler asks of the caller's organization's features. */
export interface FeatureCheck {
  /** Whether the organization has `feature` enabled; always false when the application declares none. */
  has: (feature: FeatureName) => Promise<boolean>;
}

/** The features of one request's organization, resolved on first use and kept for the rest of the request. */
export interface FeatureAccess {
  /** The declared slugs the organization has enabled; none when the application declares no features. */
  enabled: () => Promise<ReadonlySet<string>>;
  /** The slugs of `required` the organization has not enabled, in their order; none when all are. */
  missing: (required: readonly string[]) => Promise<readonly string[]>;
  /** Whether the organization has `feature` enabled. */
  has: (feature: string) => Promise<boolean>;
}

/** Whether what `resolve` answered is a list of slugs. */
const areSlugs = (answer: unknown): answer is readonly string[] =>
  Array.isArray(answer) && answer.every((slug) => typeof slug === 'string');

/** Asks `resolve` once and keeps the declared slugs it enables; a failure throws `UnansweredError`. */
const resolveEnabled = async <E>(
  { features, resolve }: FeatureDefinition,
  request: AskingCaller<E>,
  timeoutMilliseconds: number
): Promise<ReadonlySet<string>> => {
  const slugs = await answerTo({
    span: 'features',
    event: 'nube.features.resolve_failed',
    fields: { requestId: request.principal.requestId },
    ask: (signal) => {
      const { principal, claims, env } = request;
      const context: FeatureResolveContext<E> = { principal, claims, env, features, signal };
      return resolve(context as never);
    },
    isAnswer: areSlugs,
    timeoutMilliseconds,
  });
  const enabled: ReadonlySet<string> = new Set(slugs.filter((slug) => features.includes(slug)));
  return enabled;
};

/**
 * The features of one request's organization, as `features` (the object `defineFeatures` returned) answers
 * them.
 */
export const featureAccess = <E>(
  features: unknown,
  request: AskingCaller<E>,
  timeoutMilliseconds = ANSWER_TIMEOUT_MILLISECONDS
): FeatureAccess => {
  const definition = featureDefinition(features);
  let pending: Promise<ReadonlySet<string>> | undefined;
  const enabled = (): Promise<ReadonlySet<string>> => {
    if (!definition) {
      const none: Promise<ReadonlySet<string>> = Promise.resolve(new Set());
      return none;
    }
    pending ??= resolveEnabled(definition, request, timeoutMilliseconds);
    return pending;
  };
  const access: FeatureAccess = {
    enabled,
    async missing(required) {
      if (!required.length) {
        return [];
      }
      const on = await enabled();
      return required.filter((slug) => !on.has(slug));
    },
    async has(feature) {
      const on = await enabled();
      return on.has(feature);
    },
  };
  return access;
};
