# Metering

A service that charges for its calls says what one billable call uses. Nube turns each use into a
[CloudEvents 1.0](https://github.com/cloudevents/spec/blob/v1.0.2/cloudevents/spec.md) event and, once the call
has answered, sends the call's events in one batch to the billing provider you choose: OpenMeter, Lago, Autumn,
Stripe, Polar, Orb, or your own ledger. Nube holds no price, plan or provider SDK. Everything about billing
lives in one file, `meter.ts`.

```
call answers ─▶ usage events (CloudEvents) ─▶ waitUntil ─▶ onEvent ─▶ send ─▶ billing provider
                                    └─ queue: true ─▶ Queue ─▶ onEvent ─▶ send   (after 10 failed tries ─▶ <name>-usage-dlq)
```

| What             | Where                             | When it is sent                                       |
| ---------------- | --------------------------------- | ----------------------------------------------------- |
| `meter`          | The route's contract              | After a successful answer, once per billable call.    |
| `usage.track()`  | Inside the handler                | With the call's other events, whatever it answers.    |
| `value`          | Either of the above               | How many units: 1 by default, or a number you derive. |
| `check` (wallet) | `meter.ts`, asked before the call | Before the handler runs; a refusal answers 402.       |

## Start with meter.ts

`meter.ts` at the project's root lists the features routes and handlers may name, and says where usage goes:

```ts
// meter.ts
import { defineMeter } from '@arbol-ai/nube/meter';

export default defineMeter({
  features: ['lookups', 'ai_tokens'],
  async send(events, env) {
    const response = await fetch('https://openmeter.cloud/api/v1/events', {
      method: 'POST',
      headers: {
        authorization: `Bearer ${env.OPENMETER_API_KEY}`,
        'content-type': 'application/cloudevents-batch+json',
      },
      body: JSON.stringify(events),
    });
    if (!response.ok) {
      throw new Error(`OpenMeter answered ${response.status}.`);
    }
  },
});
```

That is the whole setup. `features` types every `meter` and `usage.track()` in the project, so a typo fails to
compile. Declare the key as a secret, `OPENMETER_API_KEY: bindings.secret()` in `env`, as
[Secrets](bindings.md#secrets) describes.

| Field          | Default  | What it does                                                                                       |
| -------------- | -------- | -------------------------------------------------------------------------------------------------- |
| `features`     | Any name | The features routes and handlers may name, by the names the billing provider gives them.           |
| `send`         | Required | `(events, env) => Promise`: send one batch of events. With a queue, a rejection retries the batch. |
| `onEvent`      | None     | `(event, env) => event \| null`: change one event before it is sent, or return `null` to drop it.  |
| `enabled`      | `true`   | `boolean` or `(env) => boolean`: whether usage is sent and `check` is asked.                       |
| `check`        | None     | `(request, env) => { allowed, balance? }`: whether the organization can spend before a call runs.  |
| `onCheckError` | `allow`  | `'allow'` or `'deny'`: what a call does when `check` throws or takes over 3 seconds.               |

`enabled` turns the meter off without removing it, such as for previews and local runs:

```ts
// nube.config.ts
env: { USAGE: bindings.text('sent') },
environments: { preview: { env: { USAGE: bindings.text('off') } } },

// meter.ts
enabled: ({ USAGE }) => USAGE === 'sent',
```

While it is off, nothing is sent and `check` allows every call. A Preview meters like production unless you say this, so one that has the
provider's production key bills what you try in it.

### Durable delivery: a queue

By default the events go to `send` once, inside the call's `waitUntil`, after the answer. Nube does not
retry that send: a failure is logged with the events' ids. Queues is the one reliable path, with its own retries,
delay and dead letter queue, so when usage must survive a provider failure, ask for a queue:

```ts
// nube.config.ts
meter: { queue: true },
```

Nube then declares the Queue binding `NUBE_USAGE` for a queue named `<name>-usage`, consumes it in this
Worker in batches of up to 100 and calls `send` from there. A batch that fails is retried every 60 seconds, up to
10 times, and then moves to `<name>-usage-dlq`, which keeps it for 4 days. `cf deploy` creates both queues if they
are missing. An environment apart from production (staging, a preview Worker) sends after the response instead,
so it never shares production's queue. To tune the consumer, declare `triggers.queue({ name: '<name>-usage', … })`
yourself; Nube keeps it as it is.

A Worker composed by hand passes `meter: { ...defineMeter(…), queue: { binding, name } }` to the builder and
consumes the queue with `deliverUsage(batch, env, meter)` from `@arbol-ai/nube/meter`.

## Check that usage was sent

Each batch leaves a trace of its own, whether it arrived or not:

| Where                                     | What to look for                                                                                                                        |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `vp dev`                                  | A line for each batch: `send usage lookups 3  ok  12 ms`, or `failed` with the error under it                                           |
| [Traces](observability.md), on Cloudflare | The span `send usage` in the call's own trace. With a queue, `queue usage` there, and `send usage` in the trace of `queue <name>-usage` |
| [Issues](observability.md#in-production)  | `nube.meter.delivery_failed` or `nube.meter.enqueue_failed`, with the events' `ids`: set a monitor on them                              |
| Queues, on Cloudflare                     | A backlog in `<name>-usage` that does not go down, or any message in `<name>-usage-dlq`: usage the provider never took                  |
| The billing provider                      | The same `id` on its side                                                                                                               |

The span says what it carried: `usage.events` is how many events it was given, `usage.sent` how many went after `onEvent`, `usage.lookups` the
units of that feature, and `nube.outcome` is `success` or `failure`. So the units a Worker sent in a day are a query in Traces: the
sum of `usage.lookups` over the spans named `send usage` whose outcome is `success`. Compare it with the provider's own report.

`success` means that `send` returned. Make it throw when the provider refuses, as every example here does: a `send` that ignores
the response's status hides the failure from all of the above, and the queue forgets the batch.

## Declare what a call uses

```ts
// routes/v1/records/lookup.post.ts
import { defineHandler } from '@arbol-ai/nube';

import { LookupInput, LookupOutput, lookupRecords } from '#lib/records';

/** POST /api/v1/records/lookup: records by id; each record found is billed. */
export default defineHandler({
  description: 'Look up records.',
  handler: ({ input, principal, env }) => lookupRecords(env, principal, input),
  input: LookupInput,
  output: LookupOutput,
  meter: {
    feature: 'lookups',
    value: (output) => output.records.length,
    when: (output) => output.records.length > 0,
    properties: (_output, input) => ({ source: input.source }),
  },
});
```

When every successful call is one unit, the feature's name is enough: `meter: 'lookups'`.

| Field        | Default                 | Effect                                                                                                                           |
| ------------ | ----------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `feature`    | Required                | The feature one billable call uses, by the name the billing provider gives it.                                                   |
| `value`      | 1                       | `(output, input) => number`: how many units this answer used. A negative number gives units back.                                |
| `when`       | Every successful answer | `(output, input) => boolean`: whether this answer is billable. Only `true` sends.                                                |
| `properties` | None                    | `(output, input) => Record<string, string>`: labels, up to 32 strings of up to 256 characters.                                   |
| `check`      | None                    | `true` or `(input) => number`: ask the wallet before the call runs. See [Check the balance](#check-the-balance-before-spending). |

Each function receives the output as the caller received it, checked against its schema, and the input as the
handler received it, decoded. A tool's contract and an operation of the builder take the same `meter`.

A label is an id or a short code the provider prices or groups by, such as a model's name. It is never text a
person wrote, a document number or anything else about a person: the provider keeps every label it is given.

## Track usage inside the handler

What the declaration cannot see, such as a model's tokens or a paid call to a third party, the handler records
with `usage.track()`. Each `track` is one event, sent with the call's other events after the answer, whether or
not the operation then succeeds:

```ts
handler: async ({ input, usage, env }) => {
  const { text, tokens, model } = await askModel(env, input.question);
  usage.track('ai_tokens', tokens);
  // Or with labels: usage.track('ai_tokens', { value: tokens, properties: { model } });
  return { answer: text };
},
```

A feature `meter.ts` does not list, a value that is not a finite number, or a label that is not a short string
throws a `TypeError`, which answers `INTERNAL_ERROR`: a mistake in the code fails loudly instead of losing
usage silently.

## What one event looks like

```json
{
  "specversion": "1.0",
  "id": "019c0229-0050-7301-bce3-1f2e3a4b5c6d",
  "source": "https://lookups.example.com",
  "type": "lookups",
  "subject": "org_123",
  "time": "2026-12-21T10:00:00.000Z",
  "datacontenttype": "application/json",
  "data": {
    "value": 3,
    "operation": "lookupRecords",
    "requestId": "0b6b8f8a-4f4e-4c55-9c8d-1f2e3a4b5c6d",
    "properties": { "source": "registry" }
  }
}
```

- `type` is the feature and `subject` is the verified caller's organization, never one the input names.
- `time` is when the usage happened, not when it was sent.
- Each event receives a UUIDv7 once. Two calls to the same tool in an MCP batch share a request
  id and have distinct event ids. Capture and queue deliveries reuse the original event id. Keep
  `source` and `id` intact in `onEvent` so a provider can deduplicate retries. A new invocation
  creates new events. Enforce business idempotency before recording usage.

## Send to a provider

`send` is a plain function: it receives one batch of events and the env, and calls the provider with `fetch`.
From the queue, a batch holds up to 100 events, the consumer's `maxBatchSize`; without one, a batch is one call's
events. Throw when the provider refuses: with a queue, the batch is sent again with the same ids, and without
one the failure is logged. Read the response body
only when you need it; otherwise cancel it, so the connection is released.

### OpenMeter: CloudEvents as they are

OpenMeter takes CloudEvents natively and deduplicates by `source` and `id`, so the batch goes as it is, as the
example at the top of this guide shows.

### Lago: a body of its own

Lago takes up to 100 events per request and deduplicates by `transaction_id`:

```ts
// meter.ts
import { defineMeter } from '@arbol-ai/nube/meter';

export default defineMeter({
  features: ['lookups', 'ai_tokens'],
  async send(events, env) {
    const response = await fetch('https://api.getlago.com/api/v1/events/batch', {
      method: 'POST',
      headers: { authorization: `Bearer ${env.LAGO_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        events: events.map((event) => ({
          transaction_id: event.id,
          external_subscription_id: event.subject,
          code: event.type,
          timestamp: Math.floor(Temporal.Instant.from(event.time).epochMilliseconds / 1000),
          properties: { value: event.data.value, ...event.data.properties },
        })),
      }),
    });
    await response.body?.cancel();
    if (!response.ok) {
      throw new Error(`Lago answered ${response.status}.`);
    }
  },
});
```

A client library works as well, such as `ky` or `ofetch`, inside `send`. Turn its own retries off when you use
a queue: the queue already retries a batch with the same ids, and two layers of retries multiply the requests.

### Autumn: track and check the balance

[Autumn](https://useautumn.com) keeps each customer's balance per feature. `balances.track` spends from it and
`balances.check` says whether a customer can spend. This `meter.ts` tracks each event and guards spending with
the same balance:

```ts
// meter.ts
import { defineMeter } from '@arbol-ai/nube/meter';

const AUTUMN = 'https://api.useautumn.com/v1';

/** Autumn's headers: the secret key, from a Worker secret, and the API version these bodies follow. */
const headers = (env: Env) => ({
  authorization: `Bearer ${env.AUTUMN_SECRET_KEY}`,
  'content-type': 'application/json',
  'x-api-version': '2.8.0',
});

export default defineMeter({
  features: ['lookups', 'ai_tokens'],

  // One request per event, each with its own idempotency_key.
  async send(events, env) {
    const failures: unknown[] = [];
    for (const event of events) {
      try {
        const response = await fetch(`${AUTUMN}/balances.track`, {
          method: 'POST',
          headers: headers(env),
          body: JSON.stringify({
            customer_id: event.subject,
            feature_id: event.type,
            value: event.data.value,
            properties: event.data.properties,
            timestamp: Temporal.Instant.from(event.time).epochMilliseconds,
            idempotency_key: `${event.subject}:${event.id}`,
            overage_behavior: 'overflow',
          }),
          signal: AbortSignal.timeout(5000),
        });
        await response.body?.cancel();
        // 409: Autumn already counted this event, so a retried batch skips it.
        if (!response.ok && response.status !== 409) {
          failures.push(new Error(`Autumn answered ${response.status}.`));
        }
      } catch (error) {
        failures.push(error);
      }
    }
    // Thrown after the last event: a batch mixes organizations, and one must not hold back the others.
    if (failures.length) {
      throw new AggregateError(failures, `Autumn did not count ${failures.length} events.`);
    }
  },

  // The wallet: whether the customer's balance covers what the call would spend.
  async check({ organizationId, feature, value }, env) {
    const response = await fetch(`${AUTUMN}/balances.check`, {
      method: 'POST',
      headers: headers(env),
      body: JSON.stringify({ customer_id: organizationId, feature_id: feature, required_balance: value }),
      signal: AbortSignal.timeout(2000),
    });
    if (!response.ok) {
      throw new Error(`Autumn answered ${response.status}.`);
    }
    const verdict = (await response.json()) as { allowed: boolean; balance?: { remaining?: number } | null };
    return { allowed: verdict.allowed, balance: verdict.balance?.remaining };
  },
  onCheckError: 'allow',
});
```

The key is a [secret](bindings.md#secrets), and the queue is what retries a `send` that throws:

```ts
// nube.config.ts
import { defineConfig } from '@arbol-ai/nube/config';
import { bindings } from 'cf/config';

export default defineConfig({
  // …
  env: { AUTUMN_SECRET_KEY: bindings.secret() },
  meter: { queue: true },
});
```

When Autumn itself fails on `check`, the work goes on: only an explicit `allowed: false` refuses it.

- **Create the customer first**, when the organization is created: `POST` its id as `customer_id` to
  `customers.get_or_create`. `balances.track` and `balances.check` answer 404 for a customer Autumn does not know. On
  `check` that is a failure and not a refusal, so the call runs, and its usage is retried until the customer exists
  or the queue gives up.
- **`overage_behavior: 'overflow'`** counts all of the usage and lets the balance go below zero. Autumn's default,
  `cap`, stops at zero and loses the rest.
- **The idempotency key starts with the organization**, because the whole Autumn account shares its keys. Autumn
  remembers each for 24 hours.
- **An event Autumn keeps refusing takes its batch to the dead letter queue**, with the events already counted. Fix
  the cause and send the batch again within 24 hours, so Autumn counts only what is missing.
- **Give each environment its own key**, such as one of Autumn's sandbox, or turn its meter off with
  [`enabled`](#start-with-meterts): one that has production's key spends real balances.
- **A key in the Secrets Store**, named in [`secretsStore`](bindings.md#secrets), is an object and not a string: read it with
  `await env.AUTUMN_SECRET_KEY.get()`.

### Stripe, Polar, Orb and your own ledger

`send` is a plain function, so any provider fits. Map `event.id` to its idempotency field (Stripe's `identifier`,
Polar's `external_id`, Orb's `idempotency_key`), `event.subject` to its customer, and `event.data.value` to its
quantity. To keep usage in your own database, write each event in `send` with `event.id` as a unique key.

### Enrich or drop events

`onEvent` runs for every event before `send`, with the env. Use it to look up the provider's customer id or to
drop usage you never bill:

```ts
async onEvent(event, env) {
  const customer = await env.CUSTOMERS.get(event.subject);
  return customer ? { ...event, subject: customer } : null;
},
```

It receives a copy of the event, so changing it changes nothing else. A rejection fails the batch like `send`'s.

## Check the balance before spending

`check` in `meter.ts` answers whether an organization can spend: ask the provider (as with Autumn above), or
read your own wallet. A route asks it before its handler runs:

```ts
meter: { feature: 'lookups', check: (input) => input.ids.length },
```

`check: true` asks for one unit. When `check` answers `{ allowed: false }`, the call answers **402
`USAGE_LIMIT_REACHED`** and the handler never runs. The OpenAPI document lists 402 only for routes that declare
`meter`.

A handler can also ask in the middle of its work, such as before a costly model call:

```ts
const { allowed, balance } = await usage.check('ai_tokens', estimatedTokens);
if (!allowed) {
  throw errors.USAGE_LIMIT_REACHED();
}
```

When `check` throws or takes longer than 3 seconds, Nube logs `nube.meter.check_failed` and follows
`onCheckError`: `allow` (the default) lets the call run, so a provider outage never takes your service down;
`deny` answers 402. `.build()` refuses a route that declares `check` when `meter.ts` states none.

## Delivery guarantees

- **After the answer, never before.** A call's events are built on a timer inside its `waitUntil`: they can neither
  delay the answer nor change it. Each call sends at most one batch.
- **Only a success, for the declared meter.** A failure sends nothing from `meter`, and neither does an answer whose
  `when` is not `true`. `usage.track()` sends whatever the call answers.
- **Without a queue, one attempt.** A batch `send` rejects is not tried again: it is logged as
  `nube.meter.delivery_failed` with the events' `ids`, and a configured capture can record the usage (see
  [Validate spend](#validate-spend)). A declaration that throws logs `nube.meter.evaluation_failed`. For
  billing that must not lose an event to a provider's brief outage, use the queue.
- **With a queue, bounded retries.** The queue keeps what it accepts, and its consumer retries every 60 seconds
  up to 10 times before the dead letter queue, with the same ids. A queue that refuses the batch logs
  `nube.meter.enqueue_failed` with the events' `ids`.
- **A provider can see duplicates.** Providers that deduplicate by the event's id count each event once. Autumn and
  Stripe deduplicate for 24 hours only: a dead letter queue replayed after a day can count events twice.
- **Off when you say so.** With `enabled` false nothing is sent, and a call without a background context, such as
  a test's `handler(request, env)`, sends nothing.
- **What must never be lost**, such as a call's minutes, belongs in the service's own database, written in the
  transaction that produces it, and sent from there.

## Validate spend

With [capture](capture.md) configured, a project can write each call's events
into its capture record's `usage` field, with the same `id` the provider received. To see what one call was
charged, look it up by its request id (the `x-request-id` header) with Basin SQL:

```sql
SELECT "requestId", "organizationId", "operation", "usage"
FROM default.captures
WHERE "requestId" = '0b6b8f8a-4f4e-4c55-9c8d-1f2e3a4b5c6d'
LIMIT 10;
```

For totals per organization and feature, give each usage event a row of its own, as
[Capture](capture.md#one-row-per-usage-event) shows, and sum them:

```sql
SELECT organization_id, feature, SUM(value) AS units
FROM default.usage
WHERE to_timestamp_millis(occurred_at) >= '2026-12-01T00:00:00Z'
GROUP BY organization_id, feature
ORDER BY units DESC
LIMIT 100;
```

Compare the totals with the provider's usage report, and look up a missing event by its `id`. To try a change
before trusting a provider with it:

1. **In tests**, pass a `send` that keeps each batch and assert the events: their `type`, `subject` and
   `data.value`. Nube's own tests do exactly this.
2. **Locally**, `vp dev` runs the meter and its queue in the same server, and prints [a line for each
   batch](#check-that-usage-was-sent). Point `send` at a provider on `http://localhost:…`.
3. **Before production**, send to the provider's sandbox or test mode first and compare its usage with the
   capture records by `id`.
4. **After a failure**, fix the cause and [send the batch again](#delivery-guarantees), with the same ids.

## Types

From `@arbol-ai/nube/meter`:

| Type / function  | What it is                                                                                      |
| ---------------- | ----------------------------------------------------------------------------------------------- |
| `defineMeter()`  | `meter.ts`'s default export: `features`, `send`, `onEvent`, `enabled`, `check`, `onCheckError`. |
| `deliverUsage()` | The queue's consumer, for a Worker composed by hand.                                            |
| `UsageEvent`     | One event, as CloudEvents 1.0 defines it.                                                       |
| `UsageRequest`   | What `check` is asked: `organizationId`, `feature`, `value`, `operation`.                       |
| `UsageVerdict`   | What `check` answers: `allowed` and optionally `balance`.                                       |
| `UsageTracker`   | The handler's `usage`: `track()` and `check()`.                                                 |
| `OperationMeter` | A contract's `meter`, or the feature's name alone.                                              |
