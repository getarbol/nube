# Call a service that is not yours

`createFetch`, from `@arbol-ai/nube/fetch`, is a `fetch` for one service. Give it the address and the credential once; each
call says its path and what it expects back:

```ts
// lib/laboratory.ts
import { t } from '@arbol-ai/nube';
import { createFetch } from '@arbol-ai/nube/fetch';

const LabSample = t.Object({ number: t.String(), state: t.Enum(['RECEIVED', 'ANALYZED']) });

export const connectLaboratory = (env: Env) => {
  const laboratory = createFetch({
    origin: 'https://api.laboratory.example/v2',
    headers: async () => ({ 'x-api-key': await env.LABORATORY_API_KEY.get() }),
  });
  return {
    sample: (number: string) => laboratory(`/samples/${encodeURIComponent(number)}`, { answer: LabSample }),
    request: (number: string, test: string) =>
      laboratory('/requests', {
        method: 'POST',
        json: { number, test },
        answer: t.Object({ id: t.String() }),
      }),
    report: (id: string) => laboratory(`/reports/${encodeURIComponent(id)}`, { answer: 'bytes' }),
    cancel: (id: string) => laboratory(`/requests/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  };
};
```

| `answer`     | The call answers                                              |
| ------------ | ------------------------------------------------------------- |
| A schema     | The JSON it describes, without the fields it does not name    |
| `'bytes'`    | `{ bytes, type }`, a file                                     |
| `'response'` | The `Response` of a success, its body unread, to stream it on |
| Left out     | Nothing: the body is discarded                                |

Give `createFetch` a `fetcher`, the [Service Binding](bindings.md#other-workers) of another Worker of your account, and its calls never leave Cloudflare:
`createFetch({ origin, headers, fetcher: env.PAYER })`.

A call also takes `query`, `body` for a form or a file, `headers`, the request's `signal`, and `timeoutMs` and `maxBytes`
when 15 seconds or 4 MiB do not fit it.

## When it fails

A call answers what you asked for or throws an `UpstreamError`. Leave it alone and the caller of your API gets
`UPSTREAM_TIMEOUT`, `UPSTREAM_UNAVAILABLE` or `OUTCOME_UNKNOWN`, [standard errors](../reference/standard-errors.md) that say
nothing of the service. Catch it when you know more:

```ts
import { UpstreamError } from '@arbol-ai/nube/fetch';

try {
  return await laboratory.sample(number);
} catch (error) {
  if (error instanceof UpstreamError && error.status === 404) {
    throw errors.SAMPLE_NOT_FOUND();
  }
  throw error;
}
```

| Field              | Holds                                                                                                  |
| ------------------ | ------------------------------------------------------------------------------------------------------ |
| `fault`            | `timeout`, `unreachable`, `refused` (a status that is no success) or `unreadable` (not what you asked) |
| `status`           | The status it answered                                                                                 |
| `reason`           | What could not be used: `too_large`, `invalid_json`, `unexpected_content_type`, `undeclared`, …        |
| `cause`            | The error the connection failed with. Its message may hold an address: never answer it                 |
| `refusal`          | The JSON of a refusal, for the code it gives. Never log it or answer it                                |
| `retryAfter`       | The seconds it asks to wait                                                                            |
| `isOutcomeUnknown` | A `POST` or a `PATCH` may have been done although nobody said so: look before you repeat it            |

Left alone, it is logged with its `fault`, `status` and `reason` in its message, which the caller never learns, beside the
[`nube.operation.failed`](observability.md#the-nube-lines) line of the call.

When a service answers JSON that `answer` does not describe, the caller reads `UPSTREAM_UNAVAILABLE` and the log says which
field to correct: `A service answered what its call does not declare: /claims/1/id must be string.`

For a website a person signs in to, with cookies and forms, use
[`portalSession`](provider-integrations.md#a-website-without-an-api).

Nothing is repeated for you: only you know what is safe to repeat. A redirect is a refusal, because following it would carry
the credential to another address. A path with a `.` or `..` segment throws, so what a caller sends cannot reach another
part of the service.

## An address someone gave you

`publicDestination(address)` answers the URL when a Worker may send a request there for someone it does not control, such as
a server an organization registered: https on its default port, to a public name. Anything else answers `undefined`.
