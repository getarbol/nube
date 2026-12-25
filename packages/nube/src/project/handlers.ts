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

/** Compose file handlers with explicit fallbacks, preserving the platform's execution context. */
export const projectHandlers = <E>(events: ProjectEvents<E>, fallback: Handlers<E> = {}): Handlers<E> => {
  const handlers: Handlers<E> = { ...fallback };
  if (events.crons?.length) {
    const schedules = new Map<string, ProjectCron<E>[]>();
    for (const module of events.crons) {
      const { cron } = module;
      if (!cron.trim()) {
        throw new TypeError('A cron module must export a nonempty cron expression.');
      }
      schedules.set(cron, [...(schedules.get(cron) ?? []), module]);
    }
    handlers.scheduled = async function scheduled(controller, env, context) {
      const matched = schedules.get(controller.cron);
      if (!matched) {
        if (fallback.scheduled) {
          await fallback.scheduled.call(this, controller, env, context);
          return;
        }
        throw new Error('No module handles this cron trigger.');
      }
      await Promise.all(
        matched.map(({ name, handler }) =>
          inSpan(`cron ${name}`, async () => {
            await handler.call(this, controller, env, context);
          })
        )
      );
    };
  }
  if (events.queues && Object.keys(events.queues).length) {
    const queues = new Map(Object.entries(events.queues));
    handlers.queue = async function queue(batch, env, context) {
      const handler = queues.get(batch.queue) ?? fallback.queue;
      if (!handler) {
        throw new Error('No module handles this queue; the batch must be retried.');
      }
      await handler.call(this, batch as MessageBatch<never>, env, context);
    };
  }
  if (events.email && Object.keys(events.email).length) {
    const recipients = new Map(Object.entries(events.email));
    handlers.email = async function email(message, env, context) {
      const handler = recipients.get(message.to) ?? recipients.get('_default') ?? fallback.email;
      if (!handler) {
        message.setReject('This recipient is not configured.');
        return;
      }
      await handler.call(this, message, env, context);
    };
  }
  return handlers;
};
