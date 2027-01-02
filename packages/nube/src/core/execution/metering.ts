/**
 * Metering's hook in the core. A billable call becomes usage events in the CloudEvents 1.0 format: the
 * declared `meter` of an operation once it has answered, and `usage.track()` from its handler.
 */
import { ownName } from '../application/manifest';
import type { OperationName, OperationShape } from '../application/manifest';
import { standardErrors } from '../errors/errors';
import type { Failure } from '../errors/errors';
import type { Result } from '../errors/result';
import type { Principal } from '../identity/admission';
import { isRecord, ProjectError } from '../internal/checks';
import { delay, untilAborted } from '../internal/wait';
import { annotateSpan, inSpan, logFailure, showFinished, switchedOn } from '../observability/telemetry';
import type { BackgroundContext, LogFields } from '../observability/telemetry';
import { timeOrderedUuid } from '../schemas/ids';
import type { ExecutionCall } from './execution';

/** The feature names `meter.ts` lists, or any string when it lists none. */
export type MeterFeature = NubeRegister extends { meter: infer F extends string } ? F : string;

/** The most properties one usage event keeps. */
const MAX_PROPERTIES = 32;
/** The longest value of one property. */
const MAX_PROPERTY_LENGTH = 256;
/** How long a call waits for the meter's `check` before the failure policy answers for it. */
const CHECK_TIMEOUT_MILLISECONDS = 3000;
/** A feature name: a letter, then letters, digits, `_`, `-`, `.` or `:`, up to 64 characters. */
const FEATURE = /^[A-Za-z][\w.:\-]{0,63}$/v;

/** What one usage event's `data` holds. */
export interface UsageData {
  /** How many of the feature's units the call used; never a price, which the provider's plan decides. */
  value: number;
  /** The operation that used them, by its own name, at a former address of its route too. */
  operation: OperationName;
  /** The id of the request, which the service's logs carry. */
  requestId: string;
  /** Its labels: ids and short codes, such as a model's name, never text a person wrote. */
  properties?: Readonly<Record<string, string>>;
}

/**
 * One usage event, as CloudEvents 1.0 defines an event: `type` is the feature, `subject` the organization,
 * `time` when the usage happened and `data` how much of it.
 */
export interface UsageEvent<Feature extends string = MeterFeature> {
  /** The version of CloudEvents it follows. */
  specversion: '1.0';
  /** A UUIDv7 generated once per event, shared by capture and every queue delivery. */
  id: string;
  /** The service's configured `origin`, the same for production and every Preview, which identifies it. */
  source: string;
  /** The feature, by the name the billing provider gives it. */
  type: Feature;
  /** The organization the usage belongs to: the verified caller's. */
  subject: string;
  /** When the usage happened, an RFC 3339 instant: when it was recorded, never when it was sent. */
  time: string;
  /** How `data` travels, as CloudEvents asks an event to say. */
  datacontenttype: 'application/json';
  /** How much was used, by what operation and in which request. */
  data: UsageData;
}

/** What the meter's `check` is asked: whether an organization can spend `value` units of a feature. */
export interface UsageRequest<Feature extends string = MeterFeature> {
  /** The organization that would pay: the verified caller's. */
  organizationId: string;
  /** What the call would use, by the name the billing provider gives it. */
  feature: Feature;
  /** The units the call would spend: 1 unless the operation or the handler says how many. */
  value: number;
  /** The operation asking, by its own name, at a former address of its route too. */
  operation: OperationName;
}

/** What a check answers: whether to go on and, when the provider said, the balance left. */
export interface UsageVerdict {
  /**
   * `false` answers `USAGE_LIMIT_REACHED`, and the handler of an operation that asked with `meter.check`
   * never runs.
   */
  allowed: boolean;
  /** The units left, when the provider says. Nube reads nothing in it: it is for the handler that asked. */
  balance?: number | undefined;
}

/** Sends one batch of usage events to a billing provider; a rejection in the queue consumer retries the batch. */
export type UsageSender<E = unknown, Feature extends string = MeterFeature> = (
  events: UsageEvent<Feature>[],
  env: E,
) => Promise<unknown>;

/**
 * The application's meter, which `meter.ts` declares with `defineMeter`: the features, how usage reaches the
 * billing provider and how a call asks whether it can spend.
 */
export interface MeterConfig<E = unknown, Feature extends string = string> {
  /** The features routes and handlers may name; any name when omitted. */
  features?: readonly Feature[];
  /**
   * Whether usage is metered, or a function that decides it by the environment.
   *
   * @default true
   */
  enabled?: boolean | ((env: E) => boolean);
  /** Forwards a batch of usage events to the billing provider, such as with `fetch`. */
  // eslint-disable-next-line typescript/method-signature-style -- a method's parameters are bivariant, so a meter typed by its features fits.
  send(events: UsageEvent<Feature>[], env: E): Promise<unknown>;
  /**
   * Called for each event before `send`: enrich it, such as the provider's customer id for the organization,
   * or answer `null` to drop it.
   */
  // eslint-disable-next-line typescript/method-signature-style -- a method's parameters are bivariant, so a meter typed by its features fits.
  onEvent?(
    event: UsageEvent<Feature>,
    env: E,
  ): UsageEvent<Feature> | null | undefined | Promise<UsageEvent<Feature> | null | undefined>;
  /**
   * Whether the organization can spend what a call would, before it runs: the provider's answer, or the
   * application's own wallet.
   */
  // eslint-disable-next-line typescript/method-signature-style -- a method's parameters are bivariant, so a meter typed by its features fits.
  check?(request: UsageRequest<Feature>, env: E): UsageVerdict | Promise<UsageVerdict>;
  /**
   * What a call does when `check` throws or takes longer than three seconds: `allow` lets it run and logs
   * `nube.meter.check_failed`; `deny` answers `USAGE_LIMIT_REACHED`.
   *
   * @default 'allow'
   */
  onCheckError?: 'allow' | 'deny';
  /**
   * The Queue usage goes through instead of being sent after the response: its producer binding, and its
   * name, which this Worker consumes.
   */
  queue?: {
    /** The producer binding in `env`. */
    binding: string;
    /** The queue's name in Cloudflare, by which this Worker tells its batches from those of its other queues. */
    name: string;
  };
}

/**
 * The usage a billable call of an operation is, as its contract declares it: `meter: 'lookups'` for one unit
 * per successful call, or `meter: { feature: 'lookups', value: (output) => output.data.length }`.
 */
export interface OperationMeter<Output = never, Input = never, Feature extends string = string> {
  /** The feature one billable call uses, by the name the billing provider gives it. */
  feature: Feature;
  /** Whether this answer is billable, from its output and its input; every successful answer when omitted. */
  when?: (output: Output, input: Input) => boolean;
  /** How many of the feature's units this answer used; 1 when omitted. */
  value?: (output: Output, input: Input) => number;
  /** The event's labels for this answer: ids and short codes, never text a person wrote. */
  properties?: (output: Output, input: Input) => Readonly<Record<string, string>>;
  /**
   * Asks the meter's `check` before the call runs, after its input is checked: `true` for one unit, or a
   * function of the input for how many. A refusal answers `USAGE_LIMIT_REACHED` and the handler never runs.
   */
  check?: true | ((input: Input) => number);
}

/** An operation's `meter` as a declaration states it: the feature's name alone, or the whole declaration. */
export type OperationMeterInput<Output = never, Input = never, Feature extends string = string> =
  | Feature
  | OperationMeter<Output, Input, Feature>;

/** What `usage.track()` takes beside the feature: how many units, or those and the event's labels. */
export type TrackedUsage =
  | number
  | {
      /**
       * The feature's units, never a price.
       *
       * @default 1
       */
      value?: number;
      /** The event's labels: ids and short codes, never text a person wrote. Up to 32, or `track` throws. */
      properties?: Readonly<Record<string, string>>;
    };

/** What a handler records usage with, beside the operation's declared `meter`. */
export interface UsageTracker<Feature extends string = MeterFeature> {
  /**
   * Records one usage event, whatever the call answers: units a provider charged for, such as a model's
   * tokens, `usage.track('ai_tokens', 1200)`.
   */
  track: (feature: Feature, usage?: TrackedUsage) => void;
  /** Asks the meter's `check` whether the organization can spend `value` units, 1 when omitted. */
  check: (feature: Feature, value?: number) => Promise<UsageVerdict>;
}

/** One call that answered, as a transport hands it to `recordMeter`. */
export interface MeteredCall {
  /** The name the operation is declared under. */
  operation: string;
  /** The verified caller, whose organization the usage belongs to. */
  principal: Principal;
  /** What the caller received. */
  result: Result<unknown, Failure>;
  /** Where execution left the admitted input and the usage the handler tracked. */
  call?: ExecutionCall;
}

/** What the recording points read of the application. */
export interface MeterApplication<E> {
  /** The configured origin, the events' CloudEvents `source`, whatever host a request reached. */
  origin: string;
  operations: Readonly<Record<string, OperationShape>>;
  meter?: MeterConfig<E>;
}

/**
 * One use of a feature: what a handler tracked, kept on the call until it has answered, or what its answer
 * is.
 */
export interface TrackedEvent {
  feature: string;
  value: number;
  properties?: Readonly<Record<string, string>>;
  /** When it was used, an RFC 3339 instant. */
  time: string;
}

/** What the meter calls of a Queue producer binding. */
interface UsageQueue {
  sendBatch: (messages: { body: unknown; contentType?: 'json' }[]) => Promise<unknown>;
}

/** One message of a queue batch, as the consumer settles it. */
export interface UsageMessage {
  /** One usage event, as the queue kept it. It is checked before it is sent. */
  readonly body: unknown;
  /** Says that it was sent, so the queue forgets it. */
  ack: () => void;
  /** Leaves it for a later batch. */
  retry: () => void;
}
/** A batch the usage queue delivers. */
export interface UsageBatch {
  /** The queue it comes from, by its name in Cloudflare. */
  readonly queue: string;
  /** The events it brings, each acknowledged by itself. */
  readonly messages: readonly UsageMessage[];
}

/** An operation's `meter`, its feature's name alone expanded to the declaration it stands for. */
export const operationMeter = (meter: OperationMeterInput | undefined): OperationMeter | undefined =>
  typeof meter === 'string' ? { feature: meter } : meter;

/** Refuses a feature the project does not list, or a name no provider takes. */
const checkFeature = ({ features }: Pick<MeterConfig, 'features'>, feature: unknown): string => {
  if (typeof feature !== 'string' || !FEATURE.test(feature)) {
    throw new ProjectError(
      'A usage feature is a letter, then letters, digits, _, -, . or :, up to 64 characters.',
    );
  }
  if (features && !features.includes(feature)) {
    throw new ProjectError(`Usage feature ${feature} is not one meter.ts lists in features.`);
  }
  return feature;
};

/** Refuses a value that is not a finite number. A negative value gives usage back, as a provider allows. */
const checkUnits = (value: unknown): number => {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new ProjectError('A usage value is a finite number.');
  }
  return value;
};

/** Refuses labels that are not up to 32 short strings. */
const checkProperties = (properties: unknown): Readonly<Record<string, string>> | undefined => {
  if (properties === undefined) {
    return undefined;
  }
  if (
    !isRecord(properties) ||
    Object.keys(properties).length > MAX_PROPERTIES ||
    Object.values(properties).some((label) => typeof label !== 'string' || label.length > MAX_PROPERTY_LENGTH)
  ) {
    throw new ProjectError('Usage properties are up to 32 strings of up to 256 characters each.');
  }
  return { ...(properties as Record<string, string>) };
};

/** One use, now and checked: a listed feature, a finite value (1 when absent) and up to 32 short labels. */
const checkedUsage = (
  meter: Pick<MeterConfig, 'features'>,
  feature: unknown,
  { value, properties }: { value?: unknown; properties?: unknown },
): TrackedEvent => {
  const labels = checkProperties(properties);
  return {
    feature: checkFeature(meter, feature),
    value: value === undefined ? 1 : checkUnits(value),
    ...(labels ? { properties: labels } : {}),
    time: Temporal.Now.instant().toString(),
  };
};

/** The queue the env binds for the meter, when the meter has one and the env binds it. */
const usageQueue = <E>({ queue }: MeterConfig<E>, env: E): UsageQueue | undefined => {
  const bound = queue && isRecord(env) ? env[queue.binding] : undefined;
  return isRecord(bound) && typeof bound.sendBatch === 'function'
    ? (bound as unknown as UsageQueue)
    : undefined;
};

/** The usage an answer is, or undefined when its operation's `when` says it is not billable. */
const billableUsage = (
  meter: Pick<MeterConfig, 'features'>,
  declared: OperationMeter,
  // The contract types the functions by its own output and input; the operation holds them erased.
  output: never,
  input: never,
): TrackedEvent | undefined => {
  if (declared.when && declared.when(output, input) !== true) {
    return undefined;
  }
  const value = declared.value?.(output, input);
  const properties = declared.properties?.(output, input);
  return checkedUsage(meter, declared.feature, { value, properties });
};

/** The usage each answered call is, built once for the meter and capture alike. */
const evaluated = new WeakMap<object, UsageEvent<string>[]>();

/**
 * Every usage event a call is, in order: its operation's declared `meter` when it answered its output, then
 * what its handler tracked, whatever it answered.
 */
export const callUsage = <E>(application: MeterApplication<E>, metered: MeteredCall): UsageEvent<string>[] =>
  evaluated.getOrInsertComputed(metered.call ?? metered.result, () => buildUsage(application, metered));

/** The usage events of one call, as `callUsage` describes them. */
const buildUsage = <E>(
  { meter, operations, origin }: MeterApplication<E>,
  { operation, principal, result, call }: MeteredCall,
): UsageEvent<string>[] => {
  if (!meter) {
    return [];
  }
  const called = Object.hasOwn(operations, operation) ? operations[operation] : undefined;
  const declared = operationMeter(called?.meter);
  const used = [...(call?.usage ?? [])];
  if (declared && result.ok) {
    try {
      const billable = billableUsage(
        meter,
        declared,
        result.value as never,
        call?.admitted?.decoded as never,
      );
      if (billable) {
        used.unshift(billable);
      }
    } catch (error) {
      logFailure('nube.meter.evaluation_failed', { operation, requestId: principal.requestId }, error);
    }
  }
  return used.map(({ feature, value, properties, time }) => ({
    specversion: '1.0',
    // Two calls to the same tool in an MCP batch share a request id. Each use has its own identity.
    id: timeOrderedUuid(),
    // CloudEvents `source` identifies the producer, not a live URL: the configured origin, the same for
    // production and every Preview, never the host a request reached, so a billing provider sees one service.
    source: origin,
    type: feature,
    subject: principal.organizationId,
    time,
    datacontenttype: 'application/json',
    data: {
      value,
      operation: ownName(operation, called),
      requestId: principal.requestId,
      ...(properties ? { properties } : {}),
    },
  }));
};

/** The units a batch holds of each feature: `{ lookups: 3, ai_tokens: 1520 }`. */
const sumUnits = (events: readonly UsageEvent<string>[]): Record<string, number> => {
  const units: Record<string, number> = {};
  for (const { type, data } of events) {
    units[type] = (units[type] ?? 0) + data.value;
  }
  return units;
};

/** The line that says a hand-over of usage failed, by the name of its span. */
const HAND_OVER_FAILED = {
  'queue usage': 'nube.meter.enqueue_failed',
  'send usage': 'nube.meter.delivery_failed',
} as const;

/**
 * Hands usage over in a span that says how much of each feature it carried, with a line under `vp dev`: `send
 * usage lookups 3 ok 12 ms`. `work` answers how many events went. Answers whether they did; what fails is
 * logged with their ids.
 */
const handOver = async (
  step: keyof typeof HAND_OVER_FAILED,
  events: readonly UsageEvent<string>[],
  fields: LogFields,
  work: () => Promise<number>,
): Promise<boolean> => {
  const startedAt = performance.now();
  const units = Object.entries(sumUnits(events));
  const handed = async () => {
    try {
      annotateSpan({ attributes: { 'usage.sent': await work(), 'nube.outcome': 'success' } });
      return true;
    } catch (error) {
      const failed = HAND_OVER_FAILED[step];
      annotateSpan({ attributes: { 'usage.sent': 0, 'nube.outcome': 'failure' }, error: failed });
      logFailure(failed, { ...fields, ids: events.map(({ id }) => id) }, error);
      return false;
    }
  };
  const went = await inSpan(step, handed, {
    'usage.events': events.length,
    ...Object.fromEntries(units.map(([feature, value]) => [`usage.${feature}`, value])),
  });
  const carried = units.map(([feature, value]) => `${feature} ${value}`).join(', ');
  showFinished(`${step} ${carried}`, went ? 'ok' : 'failed', startedAt);
  return went;
};

/** Hands usage events to `send` in one batch, each through `onEvent` first. Answers whether they went. */
const sendUsage = async <E>(
  meter: Pick<MeterConfig<E>, 'onEvent' | 'send'>,
  env: E,
  events: readonly UsageEvent<string>[],
  fields: LogFields,
): Promise<boolean> =>
  await handOver('send usage', events, fields, async () => {
    const outgoing: UsageEvent<string>[] = [];
    for (const event of events) {
      const forwarded = meter.onEvent ? await meter.onEvent(structuredClone(event), env) : event;
      if (forwarded) {
        outgoing.push(forwarded);
      }
    }
    if (outgoing.length > 0) {
      await meter.send(outgoing, env);
    }
    return outgoing.length;
  });

/**
 * Delivers a call's events: to the queue when one is bound, which retries them, or in one `send` after the
 * response, which does not.
 */
const deliver = async <E>(
  meter: MeterConfig<E>,
  env: E,
  events: readonly UsageEvent<string>[],
  fields: LogFields,
): Promise<boolean> => {
  const queue = usageQueue(meter, env);
  if (!queue) {
    return await sendUsage(meter, env, events, fields);
  }
  return await handOver('queue usage', events, fields, async () => {
    await queue.sendBatch(events.map((body) => ({ body, contentType: 'json' })));
    return events.length;
  });
};

/**
 * Sends the usage a call is, once it has answered: its operation's declared `meter` on success and whatever
 * its handler tracked, in one delivery after the response, as background work. It never throws.
 */
export const recordMeter = <E>(
  application: MeterApplication<E>,
  env: E,
  background: BackgroundContext | undefined,
  metered: MeteredCall,
): void => {
  const { meter } = application;
  if (!meter || !background) {
    return;
  }
  const fields = { operation: metered.operation, requestId: metered.principal.requestId };
  const deliverLater = async () => {
    try {
      // A timer, not a microtask: the answer is built and sent before a declaration runs.
      await delay(0);
      const events = callUsage(application, metered);
      if (events.length > 0) {
        await deliver(meter, env, events, fields);
      }
    } catch (error) {
      logFailure('nube.meter.delivery_failed', fields, error);
    }
  };
  try {
    if (switchedOn(meter.enabled, env, 'nube.meter.switch_failed')) {
      background.waitUntil(deliverLater());
    }
  } catch (error) {
    logFailure('nube.meter.delivery_failed', fields, error);
  }
};

/** One call as the meter reads it while it runs. */
interface MeteringCall<E> {
  env: E;
  principal: Principal;
  call: ExecutionCall;
}

/**
 * The meter's answer to whether the caller of `operation` can spend units of a feature: yes without a meter
 * or a `check`, and while the meter is off.
 */
const askVerdict = async <E>(
  { meter, operations }: MeterApplication<E>,
  { env, principal }: Pick<MeteringCall<E>, 'env' | 'principal'>,
  operation: string,
  spent: { feature: unknown; value: unknown },
): Promise<UsageVerdict> => {
  if (!meter) {
    return { allowed: true };
  }
  const request: UsageRequest<string> = {
    organizationId: principal.organizationId,
    feature: checkFeature(meter, spent.feature),
    value: checkUnits(spent.value),
    operation: ownName(operation, operations[operation]),
  };
  if (!meter.check || !switchedOn(meter.enabled, env, 'nube.meter.switch_failed')) {
    return { allowed: true };
  }
  try {
    const checking = Promise.resolve(meter.check(request, env));
    const answer: unknown = await untilAborted(checking, AbortSignal.timeout(CHECK_TIMEOUT_MILLISECONDS));
    if (!isRecord(answer) || typeof answer.allowed !== 'boolean') {
      throw new ProjectError('A usage check answers { allowed, balance? }.');
    }
    const { allowed, balance } = answer;
    return { allowed, ...(typeof balance === 'number' && Number.isFinite(balance) ? { balance } : {}) };
  } catch (error) {
    logFailure('nube.meter.check_failed', { operation, requestId: principal.requestId }, error);
    return { allowed: meter.onCheckError !== 'deny' };
  }
};

/** The name the application declares an operation under, by identity. */
export const operationName = (
  operations: Readonly<Record<string, OperationShape>>,
  operation: OperationShape,
): string => Object.keys(operations).find((name) => operations[name] === operation) ?? '';

/**
 * Asks the meter's `check` before a call runs, for an operation that declares `meter: { check }`: the units
 * the input would spend, for the verified organization.
 */
export const refusedUsage = async <E>(
  application: MeterApplication<E>,
  operation: OperationShape,
  caller: Pick<MeteringCall<E>, 'env' | 'principal'>,
  input: unknown,
): Promise<Failure | undefined> => {
  const declared = operationMeter(operation.meter);
  if (!declared?.check || !application.meter?.check) {
    return undefined;
  }
  const { allowed } = await askVerdict(
    application,
    caller,
    operationName(application.operations, operation),
    {
      feature: declared.feature,
      value: declared.check === true ? 1 : declared.check(input as never),
    },
  );
  return allowed ? undefined : standardErrors.usageLimitReached.create();
};

/**
 * What a handler records usage with: `track` keeps each event on the call, which `recordMeter` sends with the
 * call's other events after the response, and `check` asks the meter's `check`. Without a meter, usage would
 * go nowhere, so tracking throws.
 */
export const usageTracker = <E>(
  application: MeterApplication<E>,
  operation: string,
  running: MeteringCall<E>,
): UsageTracker<string> =>
  Object.freeze({
    track(feature: string, usage?: TrackedUsage) {
      const { meter } = application;
      if (!meter) {
        throw new ProjectError(
          'usage.track() sends usage to the meter: declare it in meter.ts with defineMeter.',
        );
      }
      const { call } = running;
      const tracked = checkedUsage(meter, feature, typeof usage === 'object' ? usage : { value: usage });
      call.usage = [...(call.usage ?? []), tracked];
    },
    check: (feature: string, value = 1) => askVerdict(application, running, operation, { feature, value }),
  });

/** Whether a message body is a usage event this meter sent. */
const isUsageEvent = (body: unknown): body is UsageEvent<string> =>
  isRecord(body) &&
  body.specversion === '1.0' &&
  ['id', 'source', 'type', 'subject', 'time'].every((field) => typeof body[field] === 'string') &&
  isRecord(body.data) &&
  typeof body.data.value === 'number';

/**
 * The usage queue's consumer: each event through `onEvent`, then one `send` of the batch. A failed `send`
 * retries every message, as the queue is configured to.
 */
export const deliverUsage = async <E>(
  batch: UsageBatch,
  env: E,
  meter: Pick<MeterConfig<E>, 'onEvent' | 'send'>,
): Promise<void> => {
  if (typeof meter.send !== 'function') {
    throw new ProjectError('The usage queue needs send in meter.ts to forward its events.');
  }
  const accepted: UsageMessage[] = [];
  const events: UsageEvent<string>[] = [];
  for (const message of batch.messages) {
    if (isUsageEvent(message.body)) {
      accepted.push(message);
      events.push(message.body);
    } else {
      logFailure('nube.meter.invalid_message', { queue: batch.queue });
      message.retry();
    }
  }
  if (events.length === 0) {
    return;
  }
  const went = await sendUsage(meter, env, events, { queue: batch.queue });
  for (const message of accepted) {
    if (went) {
      message.ack();
    } else {
      message.retry();
    }
  }
};
