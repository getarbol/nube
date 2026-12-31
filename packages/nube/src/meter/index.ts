/** `@arbol-ai/nube/meter`: what `meter.ts` declares, the one file metering needs. */
import type { RegisteredEnv } from '../core/application/handler';
import type { MeterConfig } from '../core/execution/metering';
import { elementsOf, refuseUnknownFields } from '../core/internal/checks';

export { deliverUsage } from '../core/execution/metering';
export type {
  MeterConfig,
  MeterFeature,
  OperationMeter,
  OperationMeterInput,
  TrackedUsage,
  UsageBatch,
  UsageData,
  UsageEvent,
  UsageMessage,
  UsageRequest,
  UsageSender,
  UsageTracker,
  UsageVerdict,
} from '../core/execution/metering';

/** What `meter.ts` states. */
export type MeterModule<E = RegisteredEnv, F extends string = string> = Omit<MeterConfig<E, F>, 'queue'>;

/** The fields `meter.ts` states. */
const METER_FIELDS: ReadonlySet<string> = new Set([
  'features',
  'enabled',
  'send',
  'onEvent',
  'check',
  'onCheckError',
]);
/** A feature name: a letter, then letters, digits, `_`, `-`, `.` or `:`, up to 64 characters. */
const FEATURE = /^[A-Za-z][\w.:\-]{0,63}$/v;

/**
 * Declares, as `meter.ts`'s default export, the meter. `features` names what is metered, `send` forwards each
 * call's usage after the response and `check` says whether an organization can spend. `onEvent` changes or
 * drops an event.
 *
 * @example
 *   // meter.ts
 *   export default defineMeter({
 *     features: ['lookups', 'ai_tokens'],
 *     async send(events, env) {
 *       const headers = { authorization: `Bearer ${env.METER_KEY}`, 'content-type': 'application/json' };
 *       const { ok } = await fetch(env.METER_URL, { method: 'POST', headers, body: JSON.stringify(events) });
 *       if (!ok) {
 *         throw new Error('The meter took no usage.');
 *       }
 *     },
 *   });
 *
 * @see [docs/guides/metering.md](https://github.com/getarbol/nube/blob/main/docs/guides/metering.md)
 */
export const defineMeter = <E = RegisteredEnv, const F extends string = string>(
  meter: MeterModule<E, F>,
): MeterModule<E, F> => {
  refuseUnknownFields('meter.ts', meter, METER_FIELDS);
  if (typeof meter.send !== 'function') {
    throw new TypeError(
      'meter.ts: send forwards usage to the billing provider: a function that calls it with fetch.',
    );
  }
  for (const field of ['onEvent', 'check'] as const) {
    if (meter[field] !== undefined && typeof meter[field] !== 'function') {
      throw new TypeError(`meter.ts: ${field} is a function.`);
    }
  }
  if (
    meter.features !== undefined &&
    (!Array.isArray(meter.features) ||
      !elementsOf(meter.features).every((feature) => typeof feature === 'string' && FEATURE.test(feature)))
  ) {
    throw new TypeError(
      'meter.ts: features are names of a letter, then letters, digits, _, -, . or :, up to 64 characters.',
    );
  }
  if (
    meter.enabled !== undefined &&
    typeof meter.enabled !== 'boolean' &&
    typeof meter.enabled !== 'function'
  ) {
    throw new TypeError('meter.ts: enabled is a boolean or a function of env.');
  }
  if (meter.onCheckError !== undefined && meter.onCheckError !== 'allow' && meter.onCheckError !== 'deny') {
    throw new TypeError('meter.ts: onCheckError is allow or deny.');
  }
  return Object.freeze(meter);
};

/**
 * The features a `meter.ts` lists, as a union of their names: what the generated registry types a route's
 * `meter` and `usage.track()` by. Any string when it lists none.
 */
export type MeterFeatures<M> = M extends { features?: readonly (infer F extends string)[] } ? F : string;
