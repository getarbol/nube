/**
 * `@arbol-ai/nube/autumn`: Autumn as who counts usage and keeps each organization's balance, for `meter.ts`.
 * It uses Autumn's HTTP API alone, without an SDK.
 */
import { Type } from 'typebox';

import type { RegisteredEnv } from '../core/application/handler';
import type { MeterConfig, UsageEvent } from '../core/execution/metering';
import { isRecord } from '../core/internal/checks';
import { secretText } from '../core/internal/secrets';
import type { Secret } from '../core/internal/secrets';
import { refuseUnknownSettings } from '../core/internal/settings';
import type { OnlyKnownSettings } from '../core/internal/settings';
import { createFetch, UpstreamError } from '../fetch';
import type { CallOptions, ServiceFetch } from '../fetch';

export type { Secret } from '../core/internal/secrets';

/** Where Autumn answers, and the version of its API that these bodies follow. */
const API = 'https://api.useautumn.com/v1';
const API_VERSION = '2.8.0';

/** What Autumn says of a balance: nothing more of it is read. */
const Verdict = Type.Object({
  allowed: Type.Boolean(),
  balance: Type.Optional(Type.Union([Type.Object({ remaining: Type.Optional(Type.Number()) }), Type.Null()])),
});

/** How this Worker is known by Autumn, by the environment it runs with. */
export interface AutumnSettings {
  /**
   * The secret key of the Autumn environment. Without one nothing is counted and every call is allowed, so a
   * Preview that has no key bills nobody.
   */
  secretKey: Secret | undefined;
  /** Labels every event carries beside its own, such as which integration it comes from. */
  properties?: Readonly<Record<string, string>>;
}

/** What `meter.ts` takes of Autumn. */
export type AutumnMeter<E> = Required<Pick<MeterConfig<E>, 'enabled' | 'send' | 'check'>>;

/** Whether Autumn refused a request, and this is the code it gave. */
const isRefusal = (error: unknown, code: string): boolean =>
  error instanceof UpstreamError && isRecord(error.refusal) && error.refusal.code === code;

/** Asks Autumn something of an organization. One it does not know is registered, and asked about again. */
const askOrRegister = async <Answer>(
  autumn: ServiceFetch,
  organizationId: string,
  ask: () => Promise<Answer>,
): Promise<Answer> => {
  try {
    return await ask();
  } catch (error) {
    if (!isRefusal(error, 'customer_not_found')) {
      throw error;
    }
    await autumn('/customers.get_or_create', { method: 'POST', json: { customer_id: organizationId } });
    return await ask();
  }
};

/** What Autumn is told of one event. */
const describeUsage = (
  { id, type, subject, time, data }: UsageEvent<string>,
  properties: AutumnSettings['properties'],
) => ({
  customer_id: subject,
  feature_id: type,
  value: data.value,
  timestamp: Temporal.Instant.from(time).epochMilliseconds,
  // The whole Autumn account shares its keys, and remembers each one for a day.
  idempotency_key: `${subject}:${id}`,
  // All of it counts, below zero too: `cap` would stop at zero and lose the rest.
  overage_behavior: 'overflow',
  // Queued, Autumn would answer before it knew whether it can count it.
  async: false,
  properties: { ...data.properties, ...properties, operation: data.operation },
});

/**
 * The meter of a `meter.ts` whose usage Autumn counts: each event spends from the balance of the caller's
 * organization, and `check` asks that balance. An organization Autumn does not know is registered, on the
 * plan its account gives to everybody. `settings` reads the Worker's environment.
 *
 * @example
 *   // meter.ts
 *   export default defineMeter({
 *     features: ['lookups'],
 *     ...autumnMeter((env) => ({ secretKey: env.AUTUMN_SECRET_KEY })),
 *   });
 *
 * @see [docs/guides/metering.md](https://github.com/getarbol/nube/blob/main/docs/guides/metering.md#autumn)
 */
export const autumnMeter = <E = RegisteredEnv, S extends AutumnSettings = AutumnSettings>(
  settings: (env: E) => S & OnlyKnownSettings<AutumnSettings, S>,
): AutumnMeter<E> => {
  const readSettings = (env: E): AutumnSettings => {
    const stated: AutumnSettings = settings(env);
    refuseUnknownSettings('autumnMeter', stated, ['secretKey', 'properties']);
    return stated;
  };
  const connect = async (secretKey: AutumnSettings['secretKey']): Promise<ServiceFetch> =>
    createFetch({
      origin: API,
      headers: {
        authorization: `Bearer ${await secretText('autumnMeter: secretKey', secretKey)}`,
        'x-api-version': API_VERSION,
      },
    });
  return {
    enabled: (env) => readSettings(env).secretKey !== undefined,
    async send(events, env) {
      const { secretKey, properties } = readSettings(env);
      const autumn = await connect(secretKey);
      /** Counts one event, or finds it counted before. */
      const count = async (event: UsageEvent<string>): Promise<void> => {
        const call: CallOptions = { method: 'POST', json: describeUsage(event, properties) };
        try {
          await askOrRegister(autumn, event.subject, async () => await autumn('/balances.track', call));
        } catch (error) {
          if (!isRefusal(error, 'duplicate_idempotency_key')) {
            throw error;
          }
        }
      };
      // One by one: Autumn's batch answers a success although it lost some. All are tried, since a batch mixes organizations.
      const counted = await Promise.allSettled(events.map(count));
      const failures = counted.flatMap((one) => (one.status === 'rejected' ? [one.reason as unknown] : []));
      if (failures.length > 0) {
        throw new AggregateError(
          failures,
          `Autumn did not count ${failures.length} of ${events.length} events.`,
        );
      }
    },
    async check({ organizationId, feature, value }, env) {
      const autumn = await connect(readSettings(env).secretKey);
      const json = { customer_id: organizationId, feature_id: feature, required_balance: value };
      const { allowed, balance } = await askOrRegister(
        autumn,
        organizationId,
        async () => await autumn('/balances.check', { method: 'POST', json, answer: Verdict }),
      );
      return { allowed, balance: balance?.remaining };
    },
  };
};
