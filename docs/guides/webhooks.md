# Receive and send webhooks

`webhook`, from `@arbol-ai/nube/webhook`, verifies a signed POST before it reads what it says. It speaks
[Standard Webhooks](https://www.standardwebhooks.com/) by itself, and any other signature you check. The file sets the path: `routes/hooks/notes.post.ts` answers
`POST /hooks/notes`, [outside the API](../../.agents/skills/nube/references/routes.md#answer-a-caller-without-a-token). Declare
`NOTES_WEBHOOK_SECRET` with [a Worker secret binding](bindings.md#secrets).

A provider that already calls an address keeps it, below the API's base path too: `routes/api/webhooks/notes.post.ts`
answers `POST /api/webhooks/notes`. Only `/api` itself, its versions and its documents belong to the API.

```ts
// routes/hooks/notes.post.ts
import { t } from '@arbol-ai/nube';
import { webhook } from '@arbol-ai/nube/webhook';

import { acceptDelivery } from '#lib/deliveries';
import { NoteId } from '#lib/notes/schemas';

export default webhook({
  secret: (env) => env.NOTES_WEBHOOK_SECRET,
  event: t.Object({ type: t.String(), noteId: NoteId.schema }),
  async handle({ event, id }, env) {
    await acceptDelivery(env, id, event);
    return new Response(null, { status: 204 });
  },
});
```

`event` says what an event is: a body that is not one answers 400 and never reaches `handle`, and fields it does not name are
dropped. Persist the event idempotently by `id`, which a sender repeats when it tries again, before you acknowledge it. The
handler also receives the signed `body`, for a payload that is not JSON, and the `headers`, of which only the signed ones can
be trusted; its third argument has `waitUntil` for work after the answer.

An invalid signature, or a timestamp more than five minutes away, returns 401. Headers spelled `svix-id`,
`svix-timestamp` and `svix-signature` are read as the standard ones. A body above `maxBytes` returns 413: 1 MiB by default.
For a rotation, have `secret` return an array of active secrets, and remove the old one as soon as the sender switches. A
secret of the account's Secrets Store is read as it comes: `secret: (env) => env.NOTES_WEBHOOK_SECRET.get()`.

## When a delivery is refused

Its sender learns the status alone. The log says why, in a `nube.webhook.rejected` line with the `requestId` and a `reason`:

| `reason`                                   | Answer | What happened                                                                     |
| ------------------------------------------ | ------ | --------------------------------------------------------------------------------- |
| `missing`, `malformed`, `expired`          | 401    | Its Standard Webhooks headers: absent, unreadable, or more than five minutes away |
| `mismatch`                                 | 401    | No active secret signed these bytes, or `verify` answered `false`                 |
| `too_large`                                | 413    | The body is above `maxBytes`                                                      |
| `invalid_length`, `aborted`, `read_failed` | 400    | The body could not be read                                                        |
| `event`                                    | 400    | The sender is who it says, and `event` does not declare what it sent              |

For `event`, the error beside the line names the field to correct, and never what it held:
`A webhook was sent what its event does not declare: /noteId must be string.`

## One address for each account

A `$name` segment of the file's path takes any value: `routes/webhooks/$provider/$account.post.ts` answers
`POST /webhooks/<provider>/<account>`. `secret`, `verify` and `handle` read the values from `params` of the context, their last
argument. Anyone writes them until the signature is checked, and a signature proves only that the sender holds the secret you
chose by them:

```ts
// routes/webhooks/$provider/$account.post.ts
import { verifyHmacSignature, webhook } from '@arbol-ai/nube/webhook';

import { accountSecret } from '#lib/accounts';

export default webhook({
  async verify({ body, headers }, env, { params }) {
    const secret = await accountSecret(env, params.provider, params.account);
    return secret !== null && verifyHmacSignature({ body, secret, signature: headers.get('x-signature') });
  },
  handle: ({ event }, env, { params }) => …,
});
```

An account you do not know answers 401 with `false`, as a wrong signature does. The first segment of the path is always a
fixed one, a file with a fixed path wins over it, and the build refuses a path that could reach the API or another file's.

## Senders with a signature of their own

GitHub, Meta, Stripe and many others sign another way. Say how with `verify` in place of `secret`; the rest is the same:

```ts
// routes/hooks/github.post.ts
import { verifyHmacSignature, webhook } from '@arbol-ai/nube/webhook';

export default webhook({
  verify: ({ body, headers }, env) =>
    verifyHmacSignature({ body, secret: env.GITHUB_SECRET, signature: headers.get('x-hub-signature-256') }),
  event: PushEvent,
  handle: ({ event }, env) => …,
});
```

| The header                    | Check it with                                                                            |
| ----------------------------- | ---------------------------------------------------------------------------------------- |
| `5257a8…` or `sha256=5257a8…` | `verifyHmacSignature({ body, secret, signature })`                                       |
| `t=1767225600,v1=5257a8…`     | `verifyTimestampedSignature({ body, label: 'v1', secret, signature, toleranceSeconds })` |
| Anything else                 | The sender's SDK, given the exact `body`                                                 |

## Sign and verify by hand

`signStandardWebhook({ id, payload, secret })` answers the headers to send with a payload.
`verifyStandardWebhook({ body, headers, secret })` checks one by hand, and answers its `id` and
`timestamp` or a failure whose `data.reason` is `missing`, `malformed`, `expired` or `mismatch`.
