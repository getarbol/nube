# Receive and send webhooks

`@arbol-ai/nube/webhook` speaks one signature scheme, [Standard Webhooks](https://www.standardwebhooks.com/).
`webhook` verifies a signed POST before parsing its payload. The file sets the path: `routes/hooks/notes.post.ts` answers
`POST /hooks/notes`, [outside the API](../../.agents/skills/nube/references/routes.md#answer-a-caller-without-a-token). Declare
`NOTES_WEBHOOK_SECRET` with [a Worker secret binding](bindings.md#secrets-and-plain-values).

A provider that already calls an address keeps it, below the API's base path too: `routes/api/webhooks/notes.post.ts`
answers `POST /api/webhooks/notes`. Only `/api` itself, its versions and its documents belong to the API.

```ts
// routes/hooks/notes.post.ts
import { webhook } from '@arbol-ai/nube/webhook';

import { acceptDelivery } from '#lib/deliveries';

export default webhook({
  secret: (env) => env.NOTES_WEBHOOK_SECRET,
  async handle({ id, json }, env) {
    await acceptDelivery(env, id, json());
    return new Response(null, { status: 204 });
  },
});
```

Implement `acceptDelivery` to validate the event schema and persist it idempotently by `id`, which a sender
repeats when it tries again, before acknowledging delivery. The signature covers the id, the timestamp and the
body. Treat every other header as untrusted metadata. The handler also receives `timestamp`, `headers`,
`rawBody` for a binary payload, a lazy UTF-8 `text` getter and a `json()` parser returning `unknown`.

An invalid signature, or a timestamp more than five minutes away, returns 401. Headers spelled `svix-id`,
`svix-timestamp` and `svix-signature` are read as the standard ones. A body above `maxBytes`
returns 413. The default is 1 MiB. For a rotation, have `secret` return an array of active secrets. Remove the
old one as soon as the sender switches.

## Sign and verify by hand

`signStandardWebhook({ id, payload, secret })` answers the headers to send with a payload.
`verifyStandardWebhook({ body, headers, secret })` checks one by hand, and answers its `id` and
`timestamp` or a failure whose `data.reason` is `missing`, `malformed`, `expired` or `mismatch`.

## Senders with a signature of their own

GitHub, Slack and Stripe, among others, sign with schemes of their own. Receive them in a plain
function, `routes/hooks/github.post.ts`, with the sender's SDK, which follows its scheme as it changes, and verify the raw bytes before
parsing them.
