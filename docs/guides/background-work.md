# Background work

Besides answering calls, a Worker runs code on a schedule, for each batch of a queue, over days in steps that never
repeat, for each email it receives, and after a response it has sent. Each is one file, and the file is the
declaration: Nube gives the Worker its trigger, its export and its binding.

| You want                                        | Write                                                                      | Or run                                     |
| ----------------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------ |
| Something every night                           | `crons/nightly-report.ts`                                                  | `nube gen cron nightly-report '0 7 * * *'` |
| Work off the request, one message at a time     | `queues/reminders.ts`, sent with `env.REMINDERS`                           | `nube gen queue reminders`                 |
| Steps that wait, retry and survive a deployment | `workflows/process-lab-request.ts`, started with `env.PROCESS_LAB_REQUEST` | `nube gen workflow process-lab-request`    |
| Mail to an address                              | `email/help@example.com.ts`                                                | `nube gen email help@example.com`          |
| A little work after the answer                  | `background.waitUntil(…)` in the handler                                   |                                            |

[`examples/clinic`](../../examples/README.md) has one of each, working together.

## Run code on a schedule

A module of `crons/` exports its schedule as a string literal, `export const cron`, and default-exports
the scheduled handler:

```ts
// crons/sweep.ts
import { findOverdueReminders, sendInBatches } from '#lib/reminders';

/** When the sweep runs: every quarter of an hour. */
export const cron = '*/15 * * * *';

/** How long past due a pending reminder waits for its own message before the sweep queues it again. */
const GRACE_PERIOD_MS = 15 * 60 * 1000;

/** Queues again each reminder still pending once its grace period is over. */
const sweep: ExportedHandlerScheduledHandler<Env> = async (controller, env) => {
  const dueBeforeMs = controller.scheduledTime - GRACE_PERIOD_MS;
  const overdueReminders = await findOverdueReminders(env.REMINDER_STATE, dueBeforeMs);
  await sendInBatches(env.REMINDERS, overdueReminders);
};

export default sweep;
```

Name a weekday, `'0 8 * * MON'` or `'0 8 * * MON-FRI'`:
[Cloudflare numbers them](https://developers.cloudflare.com/workers/configuration/cron-triggers/#supported-cron-expressions)
from 1, Sunday, where most crons have Monday, so Nube refuses a number and says the name it stands for.

The handler receives the event's controller (its `cron` and `scheduledTime`), the bindings and the execution
context. `findOverdueReminders` and `sendInBatches` live in `lib/reminders.ts`. The first lists the reminders still pending
though due before a time, and the second sends their messages in batches of a hundred, the most one
`sendBatch` takes. From the files, Nube gives the Worker its cron triggers:

- Each distinct schedule becomes one trigger. Modules that state the same schedule share it, and every one
  of them runs when it fires, side by side; when one fails, the event fails, and the others still run.
- A scheduled trigger that `triggers` in `nube.config.ts` declares for the same schedule is kept as it is.
- The schedule is a string literal in an exported `const`, in UTC. Anything else stops `vp dev` and `vp build` with a
  message that names the file.
- A schedule that `triggers` declares and no module states fails each time it fires.

Under `vp dev`, adding or removing a cron module, or changing a schedule, restarts the server so the
Worker's triggers follow the files.

### Remove the last cron

`cf deploy` replaces the Worker's crons with those of the build, except when the build has none: it then leaves the
ones that Cloudflare has, also in `cf` 1.4.0. A Worker whose last cron module was deleted is called on the old schedule, and each
call fails with `Handler does not export a scheduled() function`. End the deploy command of production with
`nube crons --push`, which leaves the Worker with exactly the crons of its build and prints each one it takes away:

```sh
bunx cf deploy --prebuilt --mode production && bunx nube crons --push
```

It reads `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`, and the token needs **Workers Scripts: Edit**, which
`cf deploy` needs too. It writes nothing when both lists are the same. It changes no cron, and fails, when the build is of a
Preview, which has the name of production's Worker, or when it cannot read the list of triggers. A cron added by hand in the
dashboard is taken away: declare it in `triggers` of `nube.config.ts` to keep it. Without `--push` it only reads, and fails if the
lists differ.

## Consume a queue

A module of `queues/` consumes one queue, and the Worker sends to it through the binding of the same name:
`queues/reminders.ts` is `env.REMINDERS`, typed by the messages the module takes. The first deployment creates the queue.
An account's queues share their names, so each carries its Worker's: in a service named `clinic` it is `clinic-reminders`.

```ts
await env.REMINDERS.send({ organizationId, reminderId });
```

```ts
// queues/reminders.ts
import { reportUnexpected } from '@arbol-ai/nube';
import { checkSchema } from '@arbol-ai/nube/schemas';

import { ReminderMessage, reminderStore } from '#lib/reminders';

/** Ten messages at a time, and five retries before one moves to the dead letter queue. */
export const consumer = { maxBatchSize: 10, maxRetries: 5, deadLetterQueue: 'reminders-dead' };

/** How long a message waits before its next attempt: 30 seconds, doubled for each attempt made. */
const retryDelaySeconds = (attempts: number): number => 30 * 2 ** (attempts - 1);

/** Delivers the reminder a message names and acknowledges the message, or retries it when delivery fails. */
const deliverMessage = async (message: Message<unknown>, env: Env): Promise<void> => {
  const checked = checkSchema(ReminderMessage, message.body);
  if (!checked.success) {
    // Retrying a message this service never sends cannot make it succeed.
    reportUnexpected(checked.error, 'queue');
    message.ack();
    return;
  }
  const { organizationId, reminderId } = checked.data;
  try {
    // A reminder deleted since its message was sent has nothing left to deliver.
    await reminderStore(env.REMINDER_STATE, env.REMINDERS, organizationId).deliver(reminderId);
    message.ack();
  } catch (error) {
    reportUnexpected(error, 'queue');
    message.retry({ delaySeconds: retryDelaySeconds(message.attempts) });
  }
};

/** Delivers each message of the batch in turn. */
const consume: ExportedHandlerQueueHandler<Env, unknown> = async (batch, env) => {
  for (const message of batch.messages) {
    await deliverMessage(message, env);
  }
};

export default consume;
```

`consumer` says how the queue delivers, with Cloudflare's own settings: `maxBatchSize`, `maxBatchTimeout`,
`maxConcurrency`, `maxRetries`, `retryDelay`, `visibilityTimeoutMs` and `deadLetterQueue`, which carries the Worker's name
too. Nube reads it without running it, so write each value as a literal. A module that exports none gets Cloudflare's
defaults. A queue that exists under another name is consumed too once `env` binds it under the
module's: `REMINDERS: bindings.queue({ name: 'old-reminders' })`.

What the consumer above does, every consumer should:

- **Check each message.** A message is input like any other: `checkSchema` refuses one the service never
  sends, and `reportUnexpected` reports the refusal by its safe description, never the message's content.
- **Settle each message.** `message.ack()` once it is handled, `message.retry({ delaySeconds })` to try it
  again later. When the handler returns, a message it neither acknowledged nor retried counts as delivered;
  when the handler throws, the whole batch is retried.
- **Deliver once.** A queue delivers each message at least once, so a message may arrive again after it was
  handled. The reminders' store delivers a reminder once however often its message arrives.
- **Name, never carry.** A reminder's message names its organization and its reminder, never what the
  reminder says, so neither the queue, its retries nor its dead letters ever hold the content.

After `maxRetries` retries, a message moves to the dead letter queue, which keeps it for inspection, or is
dropped when the consumer names none. A batch from a queue no module consumes fails, so the queue retries it rather than
lose it.

An environment apart, such as `staging`, is a Worker of its own, with a queue of its own: `clinic-staging-reminders`. A
Worker Preview consumes none, so `env.REMINDERS.send` there throws an error that says so.

## Run a process that takes days

A [Cloudflare Workflow](https://developers.cloudflare.com/workflows/) runs in steps. Each step is retried until it
succeeds, its answer is kept, and it never runs again, so a run survives errors, deployments and long waits. A module of
`workflows/` default-exports Cloudflare's own class:

```ts
// workflows/onboard-team.ts
import { WorkflowEntrypoint } from 'cloudflare:workers';
import type { WorkflowEvent, WorkflowStep } from 'cloudflare:workers';

/** What a run starts from: ids, never the data itself. */
interface OnboardTeamParams {
  organizationId: string;
}

/** Welcomes a team, waits for its first project and follows up when there is none in three days. */
export default class OnboardTeam extends WorkflowEntrypoint<Env, OnboardTeamParams> {
  override async run(event: Readonly<WorkflowEvent<OnboardTeamParams>>, step: WorkflowStep) {
    const { organizationId } = event.payload;
    await step.do('send the welcome', async () => {
      await this.env.REMINDERS.send({ organizationId, kind: 'welcome' });
    });
    await step.sleep('give it three days', '3 days');
    const projects = await step.do(
      'count projects',
      async () => await countProjects(this.env, organizationId),
    );
    if (projects === 0) {
      await step.do('follow up', async () => {
        await this.env.REMINDERS.send({ organizationId, kind: 'follow-up' });
      });
    }
  }
}
```

```ts
// routes/v1/teams/index.post.ts, inside the handler
await env.ONBOARD_TEAM.create({ id: organizationId, params: { organizationId } });
```

- `env.ONBOARD_TEAM` is typed by the class, so `create` checks `params`. `get(id)` answers a run, for its `status()`
  or to `sendEvent` to a `step.waitForEvent`.
- An `id` of your own makes starting it twice harmless: the second `create` is refused.
- `export const cron = '0 7 * * *'` in the module starts a run on that schedule, in production.
- A step's answer is stored, so return what later steps read and no more. Read and write inside steps, since what is
  outside them runs again each time the run wakes up. See the
  [rules of Workflows](https://developers.cloudflare.com/workflows/build/rules-of-workflows/).
- The Workflow is named `<worker>-<file>` in the account, and an environment apart has its own. A Worker Preview has none,
  because Cloudflare gives it none: `env.ONBOARD_TEAM.create` there throws an error that says so.

## Receive email

A module of `email/` is named after the full address it receives mail for, and `email/_default.ts` receives
mail for every other address. Each default-exports an email handler:

```ts
// email/help@example.com.ts
/** Mail to help@example.com goes to the support team's inbox. */
const receive: EmailExportedHandler<Env> = async (message) => {
  await message.forward('support-team@example.com');
};

export default receive;
```

```ts
// email/_default.ts
/** Mail to any other address is refused. */
const refuse: EmailExportedHandler<Env> = (message) => {
  message.setReject('Unknown recipient.');
};

export default refuse;
```

A message reaches the module named exactly after its recipient, else `_default`. Without either, the
Worker rejects it with `This recipient is not configured.` `forward` sends a message on to a verified
destination address of the account, and `setReject` refuses it with a permanent SMTP error.

Production's deployment routes each address that has a module to the Worker, in
[Email Routing](https://developers.cloudflare.com/email-service/configuration/email-routing-addresses/). When the
dashboard already routes one of them elsewhere, the deployment asks before it takes the rule over, and stops where nobody
can answer, as in CI: deploy once from your machine. `_default` has no address to route, so declare what it receives
with `triggers.email({ addresses: ['*@example.com'] })`, which replaces the addresses Nube reads from the files.

A recipient's domain may end like a mode or a test suffix: `email/help@example.dev.ts` handles mail to
`help@example.dev`, while `email/help@example.com.dev.ts` is the development handler of
`help@example.com`.

## Work after the response

A handler's `background` keeps work running after the response is sent:

```ts
// routes/v1/notes/index.post.ts
import { defineHandler, t } from '@arbol-ai/nube';

import { Note } from '#lib/notes/schemas';

/** POST /api/v1/notes: a new note, and, after the response, when the organization last wrote one. */
export default defineHandler({
  description: 'Write a note for the organization.',
  input: { text: t.String({ description: 'The text of the note.', minLength: 1, maxLength: 2000 }) },
  output: Note,
  http: { successStatus: 201 },
  async handler({ input, notes, env, principal, background }) {
    const note = await notes.create(input.text);
    background?.waitUntil(env.NOTES.put(`activity/${principal.organizationId}`, note.createdAt));
    return note;
  },
});
```

`background.waitUntil(promise)` is best effort: the platform bounds how long the work runs after the
response, and nothing retries it when it fails. Work that must happen goes to a queue. `background` is
absent when nothing runs the handler with a runtime context, as when a test calls `handler(request, env)`,
hence `background?.`. `context.waitUntil` does the same in a route outside the API, and a scheduled, queue or email
handler receives the execution context itself as its third argument.

## Failures

A scheduled, queue, email or Workflow handler that throws is described in a `nube.unexpected` line, or
`nube.workflow.step_failed` for a step, then thrown on: the platform records it, opens an issue and retries what it
retries, as it would without Nube. Each module, batch, run and step has a span of its own. See
[Observability](observability.md).

## Run it under vp dev

Under `vp dev`, the Worker runs every trigger locally:

- **A schedule** runs when you ask for it: open the address `vp dev` shows,
  `http://localhost:5173/cdn-cgi/local/explorer`, and choose **Cron Triggers**. A script asks the same way:

  ```sh
  curl -X POST 'http://localhost:5173/cdn-cgi/local/explorer/api/local/scheduled?worker=reminders' \
    -H 'content-type: application/json' -d '{"cron":"*/15 * * * *"}'
  ```

- **A queue** delivers what the Worker sends to its consumer within the same server, so a reminder the API
  schedules is delivered within a second.

- **A Workflow** runs its steps, waits included, and the Local Explorer shows each run and what each step answered.

- **Email** arrives at `/cdn-cgi/local/email`, with the sender and the recipient in the query and a raw
  message, headers and a `Message-ID` included, as the body:

  ```sh
  curl -X POST 'http://localhost:5173/cdn-cgi/local/email?from=sender@example.net&to=help@example.com' \
    --data-binary @message.eml
  ```

  It answers `Worker successfully processed email`, or `400` with the reason a handler gave `setReject`.
