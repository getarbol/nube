# Bindings

A binding is how the Worker reaches a Cloudflare resource: a KV namespace, a D1 database, an R2 bucket, a
queue, a Durable Object class, another Worker, Browser Run, a rate limiter or a secret. This guide declares
each kind in `nube.config.ts`, shows how `Env` types it, and covers where its data lives under `vp dev`,
which resources a deployment creates.

## Choose where data lives

| The data                                                             | Keep it in                                  | Know before you choose it                                                             |
| -------------------------------------------------------------------- | ------------------------------------------- | ------------------------------------------------------------------------------------- |
| Records people list, filter and change, related to each other        | [Postgres](database.md), over Hyperdrive    | Transactions, constraints and any query; the database is a service of its own         |
| Records in a few tables, with no database server to run              | [D1](#d1)                                   | SQLite on Cloudflare; its batches are its transactions                                |
| One thing many callers change at once, such as the bookings of a day | [A Durable Object](durable-objects.md)      | One call at a time beside its own SQLite; a list across objects needs another store   |
| What is read far more often than it changes, such as settings        | [Workers KV](#keep-a-small-list-in-kv)      | A change may take 60 seconds or more to show in other places, and the last write wins |
| Files                                                                | R2                                          | Objects of any size, streamed by a [byte route](../reference/wire-formats.md)         |
| Work for later                                                       | [A queue or a Workflow](background-work.md) | A message may arrive twice                                                            |

Whatever the store, the organization is part of the key or of every query, and it comes from `auth.organizationId`.

## Declare a binding

Bindings are the `env` of `nube.config.ts`, each made by a helper of `bindings` from `cf/config`, Cloudflare's
own configuration package:

```ts
// nube.config.ts
import { defineConfig } from '@arbol-ai/nube/config';
import { bindings } from 'cf/config';

export default defineConfig({
  origin: 'https://notes.example.com',
  compatibilityDate: '2026-10-27',
  env: {
    NOTES: bindings.kv(),
    ATTACHMENTS: bindings.r2({ name: 'notes-attachments' }),
  },
});
```

Each key is the name the Worker reads the binding by. Prepare writes the global `Env` type in
`.nube/env.d.ts` with Cloudflare's own inference, here `NOTES: KVNamespace` and
`ATTACHMENTS: R2Bucket`, so code that reads a binding nobody declared does not compile. Handlers receive
the bindings as `env`, and `context.ts` usually turns them into stores scoped to the caller's
organization; [the database guide](database.md) shows a Drizzle `db` that connects on first use.

An entry whose value is `false`, `null` or `undefined` is left out, so a binding can depend on a condition
the configuration evaluates. One name is Nube's own, and declaring it is refused: the development
token's binding, `DEVELOPMENT_TOKEN` unless `tokens.development` names another, which `vp dev` alone
declares: `DEVELOPMENT_TOKEN is the development token: Nube declares it under vp dev alone, so no
deployed Worker carries it.`

## Helpers and types

| Resource                                       | Declare                                                        | `Env` type                             |
| ---------------------------------------------- | -------------------------------------------------------------- | -------------------------------------- |
| A Workers KV namespace                         | `bindings.kv()`                                                | `KVNamespace`                          |
| A D1 database                                  | `bindings.d1({ name, id })`                                    | `D1Database`                           |
| An R2 bucket                                   | `bindings.r2({ name })`                                        | `R2Bucket`                             |
| A queue the Worker sends to                    | `bindings.queue({ name })`                                     | `Queue`, whose messages are `unknown`  |
| A Basin Pipelines stream                       | `bindings.pipeline({ streamId })`                              | `Pipeline`                             |
| One of the Worker's own Durable Object classes | `bindings.durableObject({ worker, exportName })`               | `DurableObjectNamespace` of that class |
| Another Worker, through its `fetch`            | `bindings.worker({ worker })`                                  | `Fetcher`                              |
| A named entrypoint of another Worker           | `bindings.worker({ worker, exportName, props })`               | `Fetcher`                              |
| Browser Run                                    | `bindings.browser()`                                           | `BrowserRun`                           |
| A rate limiter                                 | `bindings.rateLimit({ namespace, simple: { limit, period } })` | `RateLimit`                            |
| A secret                                       | `bindings.secret()`                                            | `string`                               |
| Secrets the account's Workers share            | `secretsStore: { id, secrets }`, [beside `env`](#secrets)      | `SecretsStoreSecret` each              |
| A plain value                                  | `bindings.text('…')` or `bindings.json({ … })`                 | The value's own type                   |

`cf/config` has a helper for the rest of Cloudflare's bindings too, among them Workers AI (`ai`),
Vectorize (`vectorize`), Hyperdrive (`hyperdrive`), Analytics Engine (`analyticsEngineDataset`), Workflows
(`workflow`) and sending email (`sendEmail`). Each is typed the same way.

## Secrets

A secret of one Worker is `bindings.secret()`: `bunx cf workers secrets put PAYMENTS_KEY` writes it, and `env.PAYMENTS_KEY`
is its value. A secret several Workers of the account read is in its
[Secrets Store](https://developers.cloudflare.com/secrets-store/), which keeps it once. Name the store and the secrets this
Worker reads:

```ts
// nube.config.ts
export default defineConfig({
  origin: 'https://orders.example.com',
  compatibilityDate: '2026-12-21',
  secretsStore: {
    id: '<store id>',
    secrets: ['PAYMENTS_KEY', 'EMAIL_KEY'],
  },
});
```

Each is a binding of the secret's own name, and its value is read when it is needed: `await env.PAYMENTS_KEY.get()`. A
secret bound under another name is Cloudflare's own `bindings.secretsStoreSecret({ storeId, secretName })` in `env`.

## Type what inference cannot

Inference reads the configuration as data. A queue binding names its queue but not the type of its
messages, and a binding to another Worker names that Worker but not its entrypoint's methods. State a
queue's message type once, in the module that owns it, by adding to the global `Env`:

```ts
// lib/reminders.ts
import { defineId, OrganizationId, t } from '@arbol-ai/nube';
import type { Static } from '@arbol-ai/nube';

/** A reminder's id: `reminder_` and 26 characters. */
export const ReminderId = defineId('reminder');

/** A message of the reminders queue: the reminder to deliver and its organization. */
export const ReminderMessage = t.Object({ organizationId: OrganizationId, reminderId: ReminderId.schema });
export type ReminderMessage = Static<typeof ReminderMessage>;

declare global {
  interface Env {
    /** The reminders queue, which nube.config.ts binds by name. */
    REMINDERS: Queue<ReminderMessage>;
  }
}
```

The module must belong to the TypeScript project, as everything in `lib/` does in the starter's
`tsconfig.json`. A binding to one of the Worker's own Durable Object classes needs none of it: `Env` types
it by its class.

## Workers KV, R2 and queues

`bindings.kv()` without an `id`, `bindings.r2({ name })` and `bindings.queue({ name })` need nothing
created beforehand: the first deployment creates the namespace, the bucket or the queue. To bind a KV
namespace that exists already, give its id: `bindings.kv({ id: '<namespace id>' })`.

A queue binding sends messages, and a module of `queues/` consumes them. A file there binds its own queue: see
[Background work](background-work.md).

### Keep a small list in KV

KV finds a value by its key and lists keys by their prefix, oldest [id](ids.md) first, up to 1,000 at a time. A list that
is newest first therefore reads every key of the organization, then the values of one page. That fits some hundreds of
records an organization; with more, or with a filter, use D1 or Postgres.

```ts
// lib/notes.ts, below the NoteId and Note that `nube gen route` writes
import { sliceList } from '@arbol-ai/nube';
import type { List, ListQuery } from '@arbol-ai/nube';

/** Every key of an organization starts with this, and none of another's does. */
const keyPrefix = (organizationId: string) => `note:${organizationId}:`;

export const findNote = (store: KVNamespace, organizationId: string, id: string) =>
  store.get<Note>(`${keyPrefix(organizationId)}${id}`, 'json');

export const saveNote = (store: KVNamespace, organizationId: string, note: Note) =>
  store.put(`${keyPrefix(organizationId)}${note.id}`, JSON.stringify(note));

/** Deletes a key whether it is there or not: find the note first, and answer your 404 when it is null. */
export const deleteNote = (store: KVNamespace, organizationId: string, id: string) =>
  store.delete(`${keyPrefix(organizationId)}${id}`);

/** The keys below a prefix, oldest first. */
const listKeys = async (store: KVNamespace, prefix: string, cursor?: string): Promise<string[]> => {
  const page = await store.list({ prefix, ...(cursor ? { cursor } : {}) });
  const keys = page.keys.map(({ name }) => name);
  return page.list_complete ? keys : [...keys, ...(await listKeys(store, prefix, page.cursor))];
};

/** One page of the organization's notes, newest first. */
export const listNotes = async (
  store: KVNamespace,
  organizationId: string,
  query: ListQuery<string>
): Promise<List<Note>> => {
  const prefix = keyPrefix(organizationId);
  const keys = await listKeys(store, prefix);
  // sliceList orders by id and cuts the page the query asks for.
  const page = sliceList(
    keys.map((key) => ({ id: key.slice(prefix.length), key })),
    query
  );
  const notes = await Promise.all(page.data.map(({ key }) => store.get<Note>(key, 'json')));
  // A note deleted since its key was listed reads as null.
  return { ...page, data: notes.filter((note) => note !== null) };
};
```

The route is `handler: ({ auth, env, input }) => listNotes(env.NOTES, auth.organizationId, input)`.

## D1

A D1 database is created before the Worker that reads it, so that its migrations can run first. Bind it by
its id, and keep a fixed local id for `vp dev`:

```ts
/** The id of the local database, which no Cloudflare account holds. */
const LOCAL_DATABASE = '00000000-0000-4000-8000-00000000d1d1';

// nube.config.ts
env: {
  NOTES_DB: bindings.d1({ name: 'notes', id: process.env.NOTES_DB_ID ?? LOCAL_DATABASE }),
},
```

Migrations are the SQL files of `migrations/`, and `cf d1 migrations apply <id>` applies those the
database has not run yet. Two scripts apply them, to the local database `vp dev` uses and to the deployed
one:

```json
{
  "scripts": {
    "migrate:local": "cf d1 migrations apply 00000000-0000-4000-8000-00000000d1d1 --local --persist-to .cloudflare/state",
    "migrate": "cf d1 migrations apply $NOTES_DB_ID"
  }
}
```

Run `bun run migrate:local` once before you call the API under `vp dev`. Before the first deployment,
create the database, apply the migrations to it and build with its id:

```sh
bunx cf d1 create --name notes      # prints the database's id
export NOTES_DB_ID=<that id>
bun run migrate
bun run deploy
```

Key every tenant row by its organization and include it in each query.

## Durable Objects

A Durable Object class is a module of `durable-objects/`, declared in `exports` and bound with
`bindings.durableObject({ worker, exportName })`, where `worker` is the Worker's own name. `Env` types the
binding by the class, so a stub's methods are checked. See [Durable Objects](durable-objects.md).

## Other Workers

Call another Nube Worker of the same account through its HTTP API, over a Service Binding. Bind it by
its Worker's name:

```ts
// nube.config.ts
env: {
  PRICING: bindings.worker({ worker: 'example-pricing' }),
},
```

`Env` types the binding as `Fetcher`. Its `fetch` reaches that Worker directly, without leaving
Cloudflare's network. The binding routes the request, not the URL's host: give the other Worker's public
URL, so its routes see the path they expect, and forward the caller's access token, `authority.token`:

```ts
// routes/v1/quotes/index.post.ts, inside the handler ({ env, authority, input, errors })
const token = authority?.token;
if (!token) {
  // An API key your apiKey admitted, or the development token: there is no token to forward.
  throw errors.FORBIDDEN();
}
let response: Response;
try {
  response = await env.PRICING.fetch('https://pricing.example.com/api/v1/quotes', {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ items: input.items }),
  });
} catch {
  throw errors.UPSTREAM_UNAVAILABLE();
}
```

The other Worker verifies the token as it verifies any caller's. Its `aud` must name that Worker's API at
its configured origin, `https://pricing.example.com/api`, or one of that Worker's `http.audiences`, and it must grant the scopes
the operation requires. A token issued for this Worker alone is refused there with `401`: have the provider
name both APIs in the token's `aud`, or list this API's audience in the other Worker's `http.audiences`.
A Service Binding reaches only a deployed Worker, which names its configured `origin` whatever host the URL
names, so the audience stays `https://pricing.example.com/api`; see
[What the Worker verifies](authentication-and-scopes.md#what-the-worker-verifies).
Read the answer as the other Worker's OpenAPI document describes it: the resource, or an RFC 9457 problem
whose `code` names the failure. Translate a failure into one of your own catalog rather than passing it on.
Never log, store or return the token. The receiver checks the original user's
[resource grant](authentication-and-scopes.md#check-one-resource) in the verified organization.

### Call an entrypoint instead

Workers of the same account can also call each other's methods, with no HTTP and no token between them. Export a class
from `entrypoints/`, and bind it with its name:

```ts
// shipping: entrypoints/quotes.ts, exported as Quotes
export default class Quotes extends WorkerEntrypoint<Env> implements QuotesEntrypoint {
  quote(sku: string, quantity: number) {
    return quoteFor(sku, quantity);
  }
}
```

```ts
// orders: nube.config.ts
env: { SHIPPING: bindings.worker({ worker: 'shipping', exportName: 'Quotes' }) },
```

The configuration names the class but not its methods. Type them once, in `env.d.ts`, by an interface both apps read:

```ts
// orders: env.d.ts
import type { QuotesEntrypoint } from 'shipping/contract';

declare global {
  namespace Cloudflare {
    interface Env {
      SHIPPING: Service<QuotesEntrypoint>;
    }
  }
}
```

`interface QuotesEntrypoint extends Rpc.WorkerEntrypointBranded { quote: (sku: string, quantity: number) => Quote }` is
all the contract is. An entrypoint trusts whoever binds it, so it is for calls the account makes, never on behalf of a
caller it did not verify. [`examples/`](../../examples/README.md) has both sides.

### Preview boundary

Nube does not support calls between Previews. A [Service Binding](https://developers.cloudflare.com/workers/previews/resources/)
targets a deployed Worker, even when the caller runs on a Preview. A token issued only for
the Preview therefore gets `401` at the deployed API. Changing the request URL cannot change
the receiving Worker's pinned origin. Keep production audiences out of Preview tokens and
Preview audiences out of production. Disable calls with side effects in branch builds.

`bindings.worker` also binds a named entrypoint of any other Worker of the same account, typed in the
global `Env` by an interface of its methods:

```ts
env: {
  SEARCH: bindings.worker({ worker: 'search', exportName: 'SearchEntrypoint' }),
},
```

Deploy the bound Worker first. Under `vp dev`, start its development server before this one's, and the
binding reaches it on your machine.

## Bindings per environment

An environment under `environments`, such as `preview` or `staging`, starts from the shared `env`. Its build
refuses a shared binding that would reach production's data, and names the key to declare:

| Shared binding                                                                         | In the environment                                                                                     |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| KV, D1 or R2 without an id or a name                                                   | Kept: the deployment creates one for that environment.                                                 |
| R2 with a name                                                                         | Kept as `<name>-<environment>`. Create that bucket once for `preview`: a Preview creates none by name. |
| One of the Worker's own Durable Object classes or entrypoints                          | Kept: it reaches the environment's own.                                                                |
| Another Worker's `fetch`                                                               | Kept: that Worker checks the token's audience.                                                         |
| Worker secrets, plain values, rate limiters, Workers AI and others that hold no data   | Kept as they are.                                                                                      |
| A secret of the account's Secrets Store, a client certificate, a private network       | Refused, as below: each is production's, whoever binds it.                                             |
| Any other: a KV, D1 or Hyperdrive id, a queue, a Workflow, another Worker's entrypoint | Refused until `environments.<name>.env` declares the environment's own, or `false` to leave it out.    |

```ts
environments: {
  preview: {
    env: {
      DATABASE: bindings.hyperdrive({ id: '<preview Hyperdrive id>' }),
      REMINDERS: false,
    },
  },
},
```

A Worker secret is inherited by name, with a value of its own. A secret of the account's Secrets Store has one value, which
production reads, so an environment declares its own under each name of `secretsStore`:

```ts
environments: {
  preview: {
    env: {
      PAYMENTS_KEY: bindings.secretsStoreSecret({ storeId: '<store id>', secretName: 'PAYMENTS_KEY_PREVIEW' }),
      EMAIL_KEY: false,
    },
  },
},
```

An environment that states a `secretsStore` of its own reads only the secrets that one names.

A binding to one of the Worker's own classes always targets the deployed Worker, even from its own Preview. So
in a Preview Nube takes those classes from the Worker's own exports and hands them over under the same names in
`env`, to handlers, `context.ts`, scheduled work and `this.env` of your own classes. It needs `compatibilityDate`
2025-11-17 or later.

## Bindings from files

A file of these folders binds itself, in SCREAMING_SNAKE_CASE, with nothing in `env`:

| File                              | `env`          | Type                                         |
| --------------------------------- | -------------- | -------------------------------------------- |
| `durable-objects/day-schedule.ts` | `DAY_SCHEDULE` | `DurableObjectNamespace<DaySchedule>`        |
| `workflows/fulfil-order.ts`       | `FULFIL_ORDER` | `Workflow<Params>`, by what its `run` takes  |
| `queues/reminders.ts`             | `REMINDERS`    | `Queue<Message>`, by what its consumer takes |

A binding you state to the same class or queue, under any key, is used instead.

## Workers AI and other remote bindings

Workers AI runs on Cloudflare alone, so `vp dev` calls it on your account: run `bunx cf auth login` first, or set
`CLOUDFLARE_API_TOKEN`. To start without an account, say `remoteBindings: false` in `nube.config.ts`; the rest works and
a call to one of them fails.

## Browser Run

`bindings.browser({ dev: { remote: true } })` makes the binding reach your account's Browser Run under
`vp dev` too, so sign in first with `bunx cf auth login`, or set `CLOUDFLARE_API_TOKEN`.

## Rate limiting

Name a rate limiting binding in `rateLimit`, and every HTTP and MCP call passes it after its
token is verified, counted per organization and actor:

```ts
env: { LIMITS: bindings.rateLimit({ namespace: '1001', simple: { limit: 100, period: 60 } }) },
rateLimit: { binding: 'LIMITS' },
```

When the binding refuses a request, Nube answers `429` with `RATE_LIMITED` and `Retry-After: 60`,
or the seconds in `rateLimit.retryAfter`. Nube counts the first MCP message on entry and asks once
more for the rest with `limit({ key, delta })`. Either refusal stops the entire batch before execution.
A caller the isolate admitted before is counted before its token is verified again, so one over the limit spends no
question to WorkOS, Clerk or whoever issued it. Every call it makes counts then, also one that is refused.
[Cloudflare's counters](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)
are approximate and local to each location. Additional calls may pass before a refusal. Use
[usage events](metering.md) for accounting.

An API key your `apiKey` does not know counts too, against the address that sent it. Only whoever
issued a key can refuse it, so each invented one spends a call that provider allows you, which everyone's sign-ins share:
an address over the limit waits a minute, answered `429` without asking. A known key never counts against its address, and
one the isolate admitted before still passes while its address waits. Workers of other zones all call from
[one address](https://developers.cloudflare.com/fundamentals/reference/http-headers/#cf-connecting-ip-in-worker-subrequests),
which says nothing of who calls: Nube never counts it nor makes it wait. A gateway that is a Worker limits its own callers.

## Secrets and plain values

`bindings.secret()` declares a value the Worker reads but the configuration never holds, such as an API
key: `Env` types it as a `string`. Under `vp dev` its value comes from `.dev.vars`; a deployment uploads it,
for example with `cf deploy --secrets-file <file>`, as [Deploying](../../.agents/skills/nube/references/delivery.md) describes.

`bindings.text('…')` and `bindings.json({ … })` hold their values in `nube.config.ts`, the build and the
generated types, so they are for configuration anyone may read, never for a credential.

## Local state and .dev.vars

Under `vp dev`, the stores are local: KV namespaces, D1 databases, R2 buckets and Durable Object storage
live in `.cloudflare/state/`, which `vp dev` and `vp preview` keep between runs and Git ignores. Delete the
folder to start empty. Queues run locally too: a message the Worker sends reaches its consumer within the
same server.

`.dev.vars` holds the local values of secrets, one `NAME=value` per line, and Git ignores it. The first `vp dev` of a
clone writes it with a fresh development token, readable only by its owner:

```text
DEVELOPMENT_TOKEN=<64 hexadecimal characters>
```

Only the secrets `env` declares take their values from it, together with the development token that
`vp dev` declares; any other line reaches no binding. A declared secret missing from it gets a warning when
the server starts. When there is no `.dev.vars`, secrets take their values from `.env` files and the
environment instead.

## What a deployment creates

| Binding                | Before the first deployment                                                                                        |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------ |
| KV, without an `id`    | Nothing: the deployment creates the namespace.                                                                     |
| R2                     | Nothing: the deployment creates the bucket.                                                                        |
| A queue                | Nothing: the deployment creates the queue and subscribes its consumer.                                             |
| D1                     | Create the database with `cf d1 create`, bind its id and apply the migrations.                                     |
| Hyperdrive             | Create one configuration per environment with `cf hyperdrive create` and bind its id; see [Database](database.md). |
| A Durable Object class | Declare it in `exports`; the deployment creates its storage.                                                       |
| Another Worker         | Deploy that Worker.                                                                                                |
| A secret               | Upload its value.                                                                                                  |

[Deploying](../../.agents/skills/nube/references/delivery.md) covers the deployment itself.
