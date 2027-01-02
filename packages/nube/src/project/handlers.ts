/** File modules use native Workers handlers; unmatched events fail instead of disappearing. */
import { inSpan } from '../core/observability/telemetry';

/** What a Worker answers besides requests. */
type Handlers<E> = Omit<ExportedHandler<E>, 'fetch'>;

/** One schedule, declared beside the code it runs. Configure its trigger in Cloudflare as well. */
export interface ProjectCron<E> {
  /** The module's name, which its span takes: `sweep` for `crons/sweep.ts`. */
  name: string;
  /** The expression, in UTC. Two modules may share one: both run. */
  cron: string;
  /** What runs. When it throws, the run is recorded as failed and Cloudflare does not repeat it. */
  handler: NonNullable<Handlers<E>['scheduled']>;
}

/** Optional background modules discovered at build time. Keys are physical queue names and recipients. */
export interface ProjectEvents<E> {
  /** The files of `crons/`. */
  crons?: readonly ProjectCron<E>[];
  /** Each consumer reads messages of its own type, so none is assumed here. */
  queues?: Readonly<Record<string, ExportedHandlerQueueHandler<E, never>>>;
  /** The files of `email/`, by the address they receive; `_default` receives the rest. */
  email?: Readonly<Record<string, NonNullable<Handlers<E>['email']>>>;
}

/** Runs the modules of the schedule that fired, all at once. */
const scheduledHandler = <E>(
  crons: readonly ProjectCron<E>[],
  fallback: Handlers<E>,
): Pick<Handlers<E>, 'scheduled'> => {
  if (crons.some(({ cron }) => !cron.trim())) {
    throw new TypeError('A cron module must export a nonempty cron expression.');
  }
  const schedules = Map.groupBy(crons, ({ cron }) => cron);
  return {
    async scheduled(controller, env, context) {
      const matched = schedules.get(controller.cron);
      if (matched) {
        await Promise.all(
          matched.map(({ name, handler }) =>
            inSpan(`cron ${name}`, async () => {
              await handler.call(this, controller, env, context);
            }),
          ),
        );
        return;
      }
      if (!fallback.scheduled) {
        throw new Error('No module handles this cron trigger.');
      }
      await fallback.scheduled.call(this, controller, env, context);
    },
  };
};

/** Gives a batch to the module of its queue. */
const queueHandler = <E>(
  queues: NonNullable<ProjectEvents<E>['queues']>,
  fallback: Handlers<E>,
): Pick<Handlers<E>, 'queue'> => {
  const consumers = new Map(Object.entries(queues));
  return {
    async queue(batch, env, context) {
      const handler = consumers.get(batch.queue) ?? fallback.queue;
      if (!handler) {
        throw new Error('No module handles this queue; the batch must be retried.');
      }
      await handler.call(this, batch as MessageBatch<never>, env, context);
    },
  };
};

/** Gives a message to the module of its recipient. */
const emailHandler = <E>(
  recipients: NonNullable<ProjectEvents<E>['email']>,
  fallback: Handlers<E>,
): Pick<Handlers<E>, 'email'> => {
  const mailboxes = new Map(Object.entries(recipients));
  return {
    async email(message, env, context) {
      const handler = mailboxes.get(message.to) ?? mailboxes.get('_default') ?? fallback.email;
      if (!handler) {
        message.setReject('This recipient is not configured.');
        return;
      }
      await handler.call(this, message, env, context);
    },
  };
};

/** Compose file handlers with explicit fallbacks, preserving the platform's execution context. */
export const projectHandlers = <E>(
  { crons = [], queues = {}, email = {} }: ProjectEvents<E>,
  fallback: Handlers<E> = {},
): Handlers<E> => ({
  ...fallback,
  ...(crons.length > 0 ? scheduledHandler(crons, fallback) : {}),
  ...(Object.keys(queues).length > 0 ? queueHandler(queues, fallback) : {}),
  ...(Object.keys(email).length > 0 ? emailHandler(email, fallback) : {}),
});
