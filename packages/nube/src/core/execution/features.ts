/**
 * Features an organization has turned on: a plan, a flag or an integration. `features.ts` says where the
 * answer comes from, a route lists what it `requires`, and a request asks once at most.
 */
import type { RegisteredEnv } from '../application/handler';
import type { Principal } from '../identity/admission';
import type { Claims } from '../identity/principal';
import { isRecord, readList, refuse, refuseUnknownFields } from '../internal/checks';
import { areTexts, requireAnswer } from './ask';
import type { AskingCaller } from './ask';

/** A feature's name in code: UPPER_SNAKE_CASE, such as `CALENDAR_SYNC`. */
const FEATURE_NAME = /^[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)*$/v;
/** A feature's slug, as the source of the answer names it: `calendar-sync`, `plan:analytics`. */
const FEATURE_SLUG = /^[A-Za-z0-9][\w.:\-]{0,63}$/v;
/** The fields `defineFeatures` takes. */
const CONFIG_FIELDS: ReadonlySet<string> = new Set(['features', 'resolve']);
/** The slugs and `resolve` of each enum `defineFeatures` returned. */
const definitions = new WeakMap<object, FeatureDefinition>();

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
 * Answers the slugs the caller's organization has enabled. A throw, another shape or more than three seconds
 * fails the call, and never enables a feature.
 */
export type FeatureResolver<E = RegisteredEnv> = (
  context: FeatureResolveContext<E>,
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

/** The slugs of `features`, in order, once each name and slug is checked. */
const readSlugs = (features: unknown): string[] => {
  if (!isRecord(features)) {
    throw new TypeError(
      "defineFeatures: features maps each name to its slug, such as { CALENDAR_SYNC: 'calendar-sync' }.",
    );
  }
  const slugs = new Set<string>();
  for (const [name, slug] of Object.entries(features)) {
    refuse(
      !FEATURE_NAME.test(name),
      `defineFeatures: ${name} is not UPPER_SNAKE_CASE; name it like CALENDAR_SYNC.`,
    );
    if (typeof slug !== 'string' || !FEATURE_SLUG.test(slug)) {
      throw new TypeError(
        `defineFeatures: ${name} is "${String(slug)}"; a slug is a letter or digit, then up to 63 letters, digits, _, ., : or -, such as calendar-sync.`,
      );
    }
    refuse(slugs.has(slug), `defineFeatures: ${name} repeats ${slug}; give each feature its own slug.`);
    slugs.add(slug);
  }
  refuse(slugs.size === 0, "defineFeatures: name at least one feature, such as { ANALYTICS: 'analytics' }.");
  return [...slugs];
};

/**
 * Names the features an organization can turn on: `Feature.CALENDAR_SYNC` is `'calendar-sync'`. A route
 * states `requires: Feature.CALENDAR_SYNC`, and a handler asks `features.has(Feature.ANALYTICS)`.
 *
 * @example
 *   export const Feature = defineFeatures({
 *     features: { ANALYTICS: 'analytics', CALENDAR_SYNC: 'calendar-sync' },
 *     resolve: fromClaims,
 *   });
 *
 * @see [docs/guides/features.md](https://github.com/getarbol/nube/blob/main/docs/guides/features.md)
 */
export const defineFeatures = <const F extends Record<string, string>, E = RegisteredEnv>(
  config: FeatureConfig<F, E> & {
    /** Each name is UPPER_SNAKE_CASE, as the constant it becomes. */
    features: { readonly [K in keyof F]: K extends Uppercase<K & string> ? F[K] : UppercaseName };
  },
): DefinedFeatures<F> => {
  refuse(typeof config !== 'object' || config === null, 'defineFeatures takes { features, resolve }.');
  refuseUnknownFields('defineFeatures', config, CONFIG_FIELDS);
  const slugs = readSlugs(config.features);
  refuse(
    typeof config.resolve !== 'function',
    'defineFeatures: resolve answers the slugs the organization has enabled; give a function, such as fromClaims.',
  );
  const named = Object.freeze({ ...config.features });
  definitions.set(named, { features: Object.freeze(slugs), resolve: config.resolve });
  return named as unknown as DefinedFeatures<F>;
};

/** The definition of an object from `defineFeatures`; undefined for any other value. */
export const featureDefinition = (features: unknown): FeatureDefinition | undefined =>
  definitions.get(features as object);

/** Reads the enabled features from the caller's token. */
export const fromClaims = ({ claims }: Pick<FeatureResolveContext, 'claims'>): readonly string[] => {
  const listed = [...readList(claims.entitlements), ...readList(claims.feature_flags)];
  return [...new Set(listed.filter((entry) => typeof entry === 'string'))];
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

/** Asks `resolve` once and keeps the declared slugs it enables; a failure throws `UnansweredError`. */
const resolveEnabled = async <E>(
  { features, resolve }: FeatureDefinition,
  { principal, claims, env }: AskingCaller<E>,
): Promise<ReadonlySet<string>> => {
  const slugs = await requireAnswer({
    span: 'features',
    event: 'nube.features.resolve_failed',
    fields: { requestId: principal.requestId },
    ask: (signal) => {
      const context: FeatureResolveContext<E> = { principal, claims, env, features, signal };
      return resolve(context as never);
    },
    isAnswer: areTexts,
  });
  return new Set(slugs.filter((slug) => features.includes(slug)));
};

/**
 * The features of one request's organization, as `features` (the object `defineFeatures` returned) answers
 * them.
 */
export const featureAccess = <E>(features: unknown, request: AskingCaller<E>): FeatureAccess => {
  const definition = featureDefinition(features);
  let pending: Promise<ReadonlySet<string>> | undefined;
  const enabled = async (): Promise<ReadonlySet<string>> => {
    pending ??= definition && resolveEnabled(definition, request);
    return (await pending) ?? new Set();
  };
  return {
    enabled,
    async missing(required) {
      if (required.length === 0) {
        return [];
      }
      const on = await enabled();
      return required.filter((slug) => !on.has(slug));
    },
    has: async (feature) => (await enabled()).has(feature),
  };
};
