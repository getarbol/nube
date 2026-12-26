# Crons, queues and Cloudflare Workflows

Each piece is one file, which `vp exec nube gen <piece> <name>` writes. The file is the declaration: never add its
trigger, export or binding to `nube.config.ts` unless you change a setting, and what you state there wins.

| Work to do | File | Binding | Durable evidence |
| --- | --- | --- | --- |
| Find a bounded page of due work on a UTC schedule | `crons/sweep.ts` | | Due time, cursor or claim |
| Distribute independent items with backpressure | `queues/imports.ts` | `env.IMPORTS`, typed by the consumer | Message ID and deduplicated job state |
| Wait, retry and resume a multi-step process | `workflows/process-lab-request.ts` | `env.PROCESS_LAB_REQUEST`, typed by `run` | Stable instance ID, checkpoints and application receipt |
| Serialize changes for one organization or object | `durable-objects/health-records.ts` | `env.HEALTH_RECORDS`, typed by the class | Keyed SQLite state |
| Answer mail to an address | `email/help@example.com.ts` | | The message's id |
| Report best-effort post-response metadata | `background.waitUntil` in the handler | | No completion guarantee |

[`examples/clinic`](https://github.com/getarbol/nube/tree/main/examples) has one of each, working together.

## Scheduled work

The file-based Worker discovers a named `cron` export and the default scheduled handler.
Use the event's scheduled time so a delayed invocation selects the intended window. Name a weekday, `MON`, never number
it: Cloudflare counts from 1, Sunday, and Nube refuses the number.
This example enqueues a sweep tick for `queues/sweeps.ts`.

```ts
// crons/sweep.ts
const sweep: ExportedHandlerScheduledHandler<Env> = async (controller, env) => {
  await env.SWEEPS.send({ scheduledTime: controller.scheduledTime });
};

export const cron = '*/15 * * * *';
export default sweep;
```

The consumer should claim bounded work from a trusted schedule, derive the organization
from the job and persist progress. A duplicate tick must not repeat completed work.
For multiple modules on the same schedule account for every handler. Review the generated
triggers and the [Cron Trigger configuration](https://developers.cloudflare.com/workers/configuration/cron-triggers/).
Stopping a schedule leaves already queued and in-flight jobs to reconcile.

## Queue consumer

`queues/imports.ts` consumes the queue `<service>-imports`, and `env.IMPORTS.send(message)` sends to it. Use the native
`ExportedHandlerQueueHandler<Env, Message>` signature: its message type is what `send` checks. Set batch size, retry limits
and a dead-letter destination in the same file, as literals:
`export const consumer = { maxBatchSize: 10, maxRetries: 5, deadLetterQueue: 'imports-dead' }`. An environment such as
`staging` has a queue of its own, `<service>-staging-imports`; a Worker Preview consumes none.

- Validate each message at entry. Prefer a stable job ID over a full provider payload.
  Verify that the job is current, belongs to that tenant and still permits the effect.
  A background consumer has no implicit HTTP principal or folder middleware.
- Claim and persist before sending. Acknowledge only durable acceptance or a confirmed
  terminal state. Quarantine malformed messages. Retry transient failures with bounded
  backoff. Do not reissue a possibly successful external write after a timeout.
- Observe queue lag, attempts and terminal failures using metadata. Document the owner of
  replays, ordering, cancellation and expiry. Drain or reconcile work before removing a consumer.

## Long-running business process

A Cloudflare Workflow is distinct from a GitHub Actions workflow. `workflows/<name>.ts` default-exports the native
[WorkflowEntrypoint](https://developers.cloudflare.com/workflows/build/workers-api/) class, with no wrapper. Start a run
with `env.PROCESS_LAB_REQUEST.create({ id, params })`, and add `export const cron = '0 7 * * *'` to start one on a schedule.
Nube names each run and step in the traces and logs a failed attempt with its stack.

1. Start with a durable, tenant-scoped receipt and deterministic instance identity.
   Reconcile a duplicate or uncertain start through the recorded instance.
2. Keep the replay path deterministic. Put reads, effects and nondeterministic decisions
   in named `step.do` callbacks. Use stable unique step names, bounded retry policies,
   `step.sleep` or `step.waitForEvent` for waits and serializable, minimal results.
3. Open and release database connections within a step. Never carry a transaction,
   a live stub or a credential through a sleep. Check cancellation, consent, remaining
   budget and tenant ownership again before each consequential effect.
4. Write the final receipt once. Let HTTP and MCP callers inspect the same state.
   Version changes must account for instances already running. Follow the
   [Rules of Workflows](https://developers.cloudflare.com/workflows/build/rules-of-workflows/).

For Previews, assume no production work is allowed. A Worker Preview has no Workflow of its own, so
`env.PROCESS_LAB_REQUEST.create` throws there: exercise it in an environment such as `staging`. Never bind a Preview to an
existing Workflow by name, which would start production's.
