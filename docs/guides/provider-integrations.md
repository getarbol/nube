# Build a provider integration

A provider integration is a Worker that reads from one external provider on behalf of an organization:
a portal that needs the organization's login, or an API. [Integration boundaries](../../.agents/skills/nube/references/integrations.md)
covers who grants access and where credentials live. This guide covers building the Worker so the next
integration is a copy of the last one with the provider swapped in.

## Start

```sh
bun create nube acme-records --no-web
```

The integration is an API and its MCP tools. Its enrollment screen, if it has one, belongs to the
service that owns installations.

## Shape

| Path              | Holds                                                                              |
| ----------------- | ---------------------------------------------------------------------------------- |
| `routes/v1/**`    | One file per operation: contract, scopes and handler                               |
| `context.ts`      | Admission and per-request dependencies: the installation and the stored login      |
| `lib/provider.ts` | The interface the operations use: `probe`, `verify` and each read                  |
| `lib/portal/`     | The upstream session: sign-in, the requests it makes and sign-out                  |
| `lib/<resource>/` | The schemas of a resource and the parser of the provider's answers                 |
| `tests/support/`  | The app in process and an invented provider                                        |
| `AGENTS.md`       | How this integration is changed and shipped. See [coding agents](coding-agents.md) |

## Operations

- **`verifyLogin`**, when the provider needs a login: the service that owns installations calls it once
  with a login. The Worker signs in, identifies the account and returns what that service stores. It is
  never an MCP tool. Its response is a contract with that service: change it only together.
- **`diagnoseConnection`**: signs in with the stored login and answers where the session stopped, with
  no member data. It takes no input, so it is the first call to make after a deploy.
- **One read operation per thing the provider answers**, each with a narrow scope and, when agents
  use it, an MCP tool whose input follows [Write an input every host reads](mcp.md#write-an-input-every-host-reads).

## A quick integration, without a database

Many integrations store nothing: each call reads the provider and answers. They still follow the
house contract, so an agent or a client cannot tell them from a service with its own tables. Here
the provider is an invented Acme API that answers a member's claims in one call.

The schemas name the provider's id once and project only the fields the API promises:

```ts
// lib/claims/schemas.ts
import { t } from '@arbol-ai/nube';
import type { Static } from '@arbol-ai/nube';

/** Acme's claim number. Numbers grow with time, so ordering by id is ordering by submission. */
export const ClaimId = t.String({
  pattern: '^CLM-[0-9]{10}$',
  description: 'A claim number: "CLM-" and 10 digits.',
});
export const ClaimStatus = t.Union([t.Literal('open'), t.Literal('paid'), t.Literal('denied')], {
  description: 'Where the claim stands.',
});
export const Claim = t.Object(
  {
    id: ClaimId,
    object: t.Literal('claim', { description: 'Always "claim".' }),
    status: ClaimStatus,
    amount: t.Integer({ minimum: 0, description: 'The billed amount, in cents.' }),
    submittedAt: t.String({ format: 'date-time', description: 'When the claim was submitted.' }),
  },
  { $id: 'Claim', additionalProperties: false }
);
export type Claim = Static<typeof Claim>;
```

The provider module is the only code that knows Acme: one bounded `fetch`, the answer checked
against Acme's schema, each claim projected field by field. Every outcome that is not a complete
answer is a failure, never an empty list:

```ts
// lib/claims/acme.ts
import { t } from '@arbol-ai/nube';
import { readJsonResponse } from '@arbol-ai/nube/body';
import { checkSchema } from '@arbol-ai/nube/schemas';

import type { Claim } from './schemas';

/** Acme's answer, as far as this integration reads it; checkSchema drops every other field. */
const AcmeClaims = t.Object({
  claims: t.Array(
    t.Object({
      number: t.String({ pattern: '^CLM-[0-9]{10}$' }),
      state: t.Union([t.Literal('OPEN'), t.Literal('PAID'), t.Literal('DENIED')]),
      amount_cents: t.Integer({ minimum: 0 }),
      submitted_at: t.String({ format: 'date-time' }),
    }),
    { maxItems: 1_000 }
  ),
});

const STATUS = { OPEN: 'open', PAID: 'paid', DENIED: 'denied' } as const;

export type AcmeOutcome =
  | { ok: true; claims: Claim[] }
  | { ok: false; code: 'UPSTREAM_UNAVAILABLE' | 'UPSTREAM_TIMEOUT' };

/** Every claim of one member, read with the organization's own Acme key. */
export const readMemberClaims = async (apiKey: string, memberId: string): Promise<AcmeOutcome> => {
  const signal = AbortSignal.timeout(5_000);
  const failed = (): AcmeOutcome => ({
    ok: false,
    code: signal.aborted ? 'UPSTREAM_TIMEOUT' : 'UPSTREAM_UNAVAILABLE',
  });
  const response = await fetch(`https://api.acme.example/v2/members/${encodeURIComponent(memberId)}/claims`, {
    headers: { authorization: `Bearer ${apiKey}`, accept: 'application/json' },
    signal,
  }).catch(() => undefined);
  if (!response?.ok) {
    void response?.body?.cancel().catch(() => {});
    return failed();
  }
  const body = await readJsonResponse(response, { maxBytes: 1_000_000, signal });
  const answer = body.ok ? checkSchema(AcmeClaims, body.value) : undefined;
  if (!answer?.success) {
    return failed();
  }
  const claims = answer.data.claims.map((claim) => ({
    id: claim.number,
    object: 'claim' as const,
    status: STATUS[claim.state],
    amount: claim.amount_cents,
    submittedAt: claim.submitted_at,
  }));
  const found: AcmeOutcome = { ok: true, claims };
  return found;
};
```

The route is the same list as anywhere else. The organization's Acme key comes from its
installation (`getIntegration`, in [Integration boundaries](../../.agents/skills/nube/references/integrations.md)),
never from one key shared by every organization, so one organization can never read another's
members. The route declares `INTEGRATION_NOT_INSTALLED`, a 404 in `errors.ts`, for an
organization without the integration:

```ts
// routes/v1/members/$memberId/claims.get.ts → GET /api/v1/members/{memberId}/claims
import { defineHandler, List, ListQuery, sliceList, t } from '@arbol-ai/nube';

import { Scope } from '#auth';
import { readMemberClaims } from '#lib/claims/acme';
import { Claim, ClaimId, ClaimStatus } from '#lib/claims/schemas';
import { getIntegration } from '#lib/integration';

export default defineHandler({
  description: "List a member's claims at Acme, newest first.",
  permissions: [Scope.CLAIMS_READ],
  mcp: 'list_member_claims',
  input: ListQuery(ClaimId, {
    memberId: t.String({ pattern: '^[A-Z0-9]{4,20}$', description: "The member's id at Acme." }),
    status: t.Optional(ClaimStatus),
  }),
  output: List(Claim),
  errors: ['INTEGRATION_NOT_INSTALLED'],
  async handler({ auth, env, input, errors }) {
    const integration = await getIntegration(env, auth.organizationId);
    if (!integration) {
      throw errors.INTEGRATION_NOT_INSTALLED();
    }
    const outcome = await readMemberClaims(integration.apiKey, input.memberId);
    if (!outcome.ok) {
      throw errors[outcome.code]();
    }
    const matching = outcome.claims.filter((claim) => !input.status || claim.status === input.status);
    return sliceList(matching, input);
  },
});
```

What makes it pass review, with no table behind it:

- `sliceList` cuts the page from the whole answer, ordered by id. It fits a provider that answers
  a bounded set at once and whose ids grow with time. When the provider pages itself and takes an
  id to start after, pass `startingAfter` through and answer `hasMore` from its answer.
- The tool keeps `openWorld` at its default, `true`: it reaches outside the service. A time-out is
  `UPSTREAM_TIMEOUT` and an outage or unreadable answer `UPSTREAM_UNAVAILABLE`, both retryable.
- `nube check` and the build apply the same rules as for any route: descriptions, strict
  objects, an input every MCP host reads and an output an agent can page.
- The test serves an invented Acme from `tests/support/`: found, none, refused key, outage,
  time-out and an answer with an unknown state, which must fail rather than drop the claim.

## Keep these properties in code

Each one is a test, not a sentence in a guide.

- **Read only.** A session signs in, opens what the read needs and submits one request. Nothing else is
  sent. Areas where the provider can create or change records are never opened.
- **The login stays with its owner.** The Worker reads the stored credential of the verified
  organization by its exact name, checks it, and never returns or logs it. Only the service that owns
  installations writes it.
- **One try at an uncertain sign-in.** A sign-in that neither clearly succeeded nor clearly failed is
  reported, not repeated: repeating it can lock the provider's account.
- **Logs carry structure, not data.** Stages, counts and fixed reasons. No document, name, record,
  credential, cookie, header or page body.
- **Bounded reads.** An upstream response is read as a stream and abandoned past a size limit.
- **An unclear answer is a failure.** Only a correlated, complete answer becomes a result. Anything else
  is a declared error, never an empty success.
- **The provider's name stays inside.** A service that stands in front of a provider can replace it one day, and its
  callers should not notice. Name fields, states and errors for what they are, answer a provider's failure with an error
  of your own, never its message, and list its names in `privateNames`, as below.
- **No throttle the provider does not ask for.** An organization's normal load can be many reads a
  second. Do not serialize reads or add a rate limit unless the provider documents one.

## Keep the provider's name to yourself

```ts
// nube.config.ts
export default defineConfig({
  origin: 'https://claims.example.com',
  compatibilityDate: '2026-10-27',
  privateNames: ['acme', 'acme cloud'],
});
```

`nube check`, and so `bun run verify`, then refuses a route, an MCP tool or an error that says one, in its description,
its values, its fields or its code: `routes/v1/claims/$claimId.get.ts: says "acme", one of the project's privateNames.`
It reads the contract, not what a provider answers at run time: project each answer field by field.

## Test

- Write each page or answer of the provider as an invented fixture in `tests/support/` and write the
  session and the parser against them. Give every outcome a case: found, none, unresolved, refused
  sign-in, uncertain sign-in and outage.
- Pin what other services rely on with a test that reads `/api/openapi.json`, which lists the routes that
  say `openapi: true`: the scopes of each
  operation, the required fields of `verifyLogin` and the fields marked `format: 'password'` or
  `writeOnly`.
- Real records, logins and tokens never enter the repository, a fixture or a log.

## Previews

A project with no staging tenant builds every Preview with production's settings: the branch's code
runs against the same identity provider, credential store and provider as production. It still admits
only tokens issued for its own URL, since the audience a token must carry is the URL the request
reached, so a production token is refused on a Preview. Cloudflare never moves [production routes or custom domains](https://developers.cloudflare.com/workers/previews/resources/)
to a Preview. A project with a staging tenant declares a `preview` environment instead, as
[Deploying](../../.agents/skills/nube/references/delivery.md) describes.

Every call carries a token of an organization that has the integration installed, issued for the
Preview's URL. A coding agent gets it from its environment's secret store, never through chat. The
Preview names its own URL as its OAuth resource, so an MCP client that signs in by itself asks the
provider for a token for that URL, which the provider must accept as an audience.
