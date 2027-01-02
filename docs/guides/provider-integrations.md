# Build a provider integration

A provider integration is a Worker that reads from one external provider on behalf of an organization:
a portal that needs the organization's login, or an API. [Integration boundaries](../../.agents/skills/nube/references/integrations.md)
covers who grants access and where credentials live. This guide covers building the Worker.

## Start

For a payer, start from one that is almost done:

```sh
bun create nube acme-insurer --payer                    # whether it covers a person
bun create nube acme-insurer --payer --authorizations   # and what it authorized
```

It comes with the lookup as an API and as an MCP tool, its permissions, [the tests that every integration
shares](#the-tests-that-every-integration-shares) and an `AGENTS.md` with the rules. Three things are left to write, each in its file:

| File                | What it says                              |
| ------------------- | ----------------------------------------- |
| `lib/portal.ts`     | How it enters the portal                  |
| `lib/answers.ts`    | Which word of the portal goes in a field  |
| `tests/examples.ts` | What the portal shows in each shared case |

Until the three are written, `bun run verify` fails and names the one that is missing, so an empty integration is never deployed.

For any other provider, start with an API:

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
| `lib/logins.ts`   | [The accounts organizations connected](#the-accounts-an-organization-connected)    |
| `lib/provider.ts` | The interface the operations use: `probe`, `verify` and each read                  |
| `lib/portal/`     | [The upstream session](#a-website-without-an-api): sign-in and the requests after  |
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
import { t, Timestamp } from '@arbol-ai/nube';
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
    billedMinor: t.Integer({ minimum: 0, description: 'The billed amount, in cents.' }),
    submittedAt: Timestamp,
  },
  { $id: 'Claim' },
);
export type Claim = Static<typeof Claim>;
```

The provider module is the only code that knows Acme. [`createFetch`](calling-services.md) bounds each call, checks its
answer against Acme's schema and drops what the schema does not name; the module projects each claim field by field:

```ts
// lib/claims/acme.ts
import { t, Timestamp } from '@arbol-ai/nube';
import { createFetch } from '@arbol-ai/nube/fetch';

import type { Claim } from './schemas';

/** Acme's answer, as far as this integration reads it. */
const AcmeClaims = t.Object({
  claims: t.Array(
    t.Object({
      number: t.String({ pattern: '^CLM-[0-9]{10}$' }),
      state: t.Enum(['OPEN', 'PAID', 'DENIED']),
      amount_cents: t.Integer({ minimum: 0 }),
      submitted_at: Timestamp,
    }),
    { maxItems: 1_000 },
  ),
});

const STATUS = { OPEN: 'open', PAID: 'paid', DENIED: 'denied' } as const;

/** Every claim of one member, read with the organization's own Acme key. */
export const readMemberClaims = async (apiKey: string, memberId: string): Promise<Claim[]> => {
  const acme = createFetch({
    origin: 'https://api.acme.example',
    headers: { authorization: `Bearer ${apiKey}` },
  });
  const { claims } = await acme(`/v2/members/${encodeURIComponent(memberId)}/claims`, { answer: AcmeClaims });
  return claims.map((claim) => ({
    id: claim.number,
    object: 'claim',
    status: STATUS[claim.state],
    billedMinor: claim.amount_cents,
    submittedAt: claim.submitted_at,
  }));
};
```

An outage, a time-out or an answer with an unknown state throws an `UpstreamError`, which callers read as
`UPSTREAM_UNAVAILABLE` or `UPSTREAM_TIMEOUT`: a failure is never an empty list.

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
    const claims = await readMemberClaims(integration.apiKey, input.memberId);
    const matching = claims.filter((claim) => !input.status || claim.status === input.status);
    return sliceList(matching, input);
  },
});
```

What makes it pass review, with no table behind it:

- `sliceList` cuts the page from the whole answer, ordered by id. It fits a provider that answers
  a bounded set at once and whose ids grow with time. For one that answers a page at a time, see
  [A provider that pages itself](#a-provider-that-pages-itself).
- The tool keeps `openWorld` at its default, `true`: it reaches outside the service.
- `nube check` and the build apply the same rules as for any route: descriptions, strict
  objects, an input every MCP host reads and an output an agent can page.
- The test serves an invented Acme from `tests/support/`: found, none, refused key, outage,
  time-out and an answer with an unknown state, which must fail rather than drop the claim.

### A provider that pages itself

There is no database here to spread `page` in. Answer the page the provider gave, and Nube writes the rest: `object` and `url`, and the `object` of each item.

| The provider answers             | You answer                | `output`              | Goes back                |
| -------------------------------- | ------------------------- | --------------------- | ------------------------ |
| Everything at once               | `sliceList(items, input)` | `List(Claim)`         | Yes                      |
| A page after an id               | `{ data, hasMore }`       | `List(Claim)`         | When the provider can    |
| A page after a cursor of its own | `{ data, nextPage }`      | `SearchResult(Claim)` | No, as a search does not |

One that pages by id takes the caller's own cursor. The route is the one of any list, with `output: List(Claim)`:

```ts
// lib/claims/claims.ts
import type { Context } from '@arbol-ai/nube';

import { openAcme } from '#lib/acme';

import { AcmeClaims, presentClaim } from './acme';
import type { ListClaims } from './schemas';

/** One page of the claims that the organization has at Acme, newest first. */
export const listClaims = async ({ auth, env }: Context, input: ListClaims) => {
  const acme = await openAcme(env, auth.organizationId);
  const { claims, has_more } = await acme('/v2/claims', {
    query: { limit: input.limit, starting_after: input.startingAfter, ending_before: input.endingBefore },
    answer: AcmeClaims,
  });
  return { data: claims.map(presentClaim), hasMore: has_more };
};
```

`openAcme` is yours: a `createFetch` with that organization's own key, as above.

One with a cursor of its own has no id to go on from. It is asked as a search is, with the `nextPage` of the page before, and its route has `output: SearchResult(Payment)`:

```ts
// lib/payments/schemas.ts
import { ListLimit, t } from '@arbol-ai/nube';
import type { Static } from '@arbol-ai/nube';

/** What a page of payments is asked by. */
export const ListPayments = t.Object({
  limit: ListLimit(),
  page: t.Optional(t.String({ maxLength: 500, description: 'The nextPage of the page before.' })),
});
export type ListPayments = Static<typeof ListPayments>;
```

```ts
// lib/payments/payments.ts
import type { Context } from '@arbol-ai/nube';

import { openAcme } from '#lib/acme';

import { AcmePayments, presentPayment } from './acme';
import type { ListPayments } from './schemas';

/** One page of the payments that the organization has at Acme, newest first. */
export const listPayments = async ({ auth, env }: Context, input: ListPayments) => {
  const acme = await openAcme(env, auth.organizationId);
  const { payments, next_cursor } = await acme('/v2/payments', {
    query: { limit: input.limit, cursor: input.page },
    answer: AcmePayments,
  });
  return { data: payments.map(presentPayment), nextPage: next_cursor };
};
```

- **`hasMore`** of the second is true while there is a `nextPage`. An empty cursor, or none, is the last page.
- **`presentClaim`** gives the provider's names yours, and leaves out `object`. A time may stay as the text it came in.
- **Rows alone** are for a query that read `page`. A list that answers a provider's rows alone fails, and the log says what to answer.
- **A limit of the provider's** smaller than yours goes in the input: `ListQuery(ClaimId, {}, { maximum: 50 })` or `ListLimit({ maximum: 50 })`.

## A website without an API

`portalSession`, from `@arbol-ai/nube/portal`, is a session with a website a person signs in to. It keeps the site's cookies
as a browser does, reaches only the addresses you admit, and answers each redirect instead of following it, since where a
sign-in lands is what says whether it worked. [`tough-cookie`](https://www.npmjs.com/package/tough-cookie) holds the cookies, and is
loaded with the first visit: add it to the project with `bun add tough-cookie`, unless `--payer` made it.

```ts
// lib/portal/session.ts
import { portalSession } from '@arbol-ai/nube/portal';

import { claimsIn, hiddenFields } from './pages';

interface Login {
  username: string;
  password: string;
}

/** The claims of a member, or `null` when the portal refuses the login. */
export const readClaims = async ({ username, password }: Login, memberId: string) => {
  const { visit } = portalSession({
    origin: 'https://portal.acme.example',
    timeoutMs: 20_000,
    // Everything together: signing in and reading.
    signal: AbortSignal.timeout(45_000),
  });
  const form = await visit('/login');
  const signedIn = await visit('/login', {
    body: new URLSearchParams({ ...hiddenFields(form.text), username, password }),
  });
  if (signedIn.redirect?.pathname !== '/home') {
    return null;
  }
  const { text } = await visit(`/claims?${new URLSearchParams({ member: memberId })}`, { follow: 2 });
  return claimsIn(text);
};
```

| Option      | Says                                                                                                         |
| ----------- | ------------------------------------------------------------------------------------------------------------ |
| `admits`    | Which addresses a visit may reach, a followed redirect included. Only those of `origin` by default           |
| `follow`    | How many redirects a visit follows, each with a `GET`: none by default                                       |
| `timeoutMs` | How long each request waits: 15 seconds by default. `signal` bounds the whole session                        |
| `maxBytes`  | How much each request reads: 4 MiB by default                                                                |
| `cookies`   | The cookies an earlier session left, from its `cookies()`. They open the account: guard them as its password |
| `fetch`     | What sends the requests, when it is a container or another Worker                                            |

A visit answers whatever status the site gives, as `fetch` does. It throws an [`UpstreamError`](calling-services.md#when-it-fails)
when no whole answer comes in time or the address is not admitted. It repeats nothing: when a form's answer is lost,
`isOutcomeUnknown` says the site may have taken it, and a sign-in is then reported, not tried again.

Read a page with a parser, such as [`linkedom`](https://www.npmjs.com/package/linkedom), or with the runtime's own
`HTMLRewriter`: a pattern over the text breaks on the first page that quotes an attribute differently.

## The accounts an organization connected

A Worker that signs in for an organization needs to know which accounts it connected and with which login. When WorkOS is
where the organization lives, it holds both: an
[authorization resource](https://workos.com/docs/fga/resource-types) of the type `integration` for each account, and an
object of its [Vault](https://workos.com/docs/vault/quick-start) with the login, encrypted. The service where a person connects the
account writes them, and `workosLogins` reads them:

```ts
// lib/logins.ts
import { t } from '@arbol-ai/nube';
import { workosLogins } from '@arbol-ai/nube/workos';

export const Login = t.Object({
  username: t.String({ minLength: 1, secret: true }),
  password: t.String({ minLength: 1, secret: true, format: 'password' }),
});

export const logins = workosLogins({
  provider: 'acme',
  apiKey: (env) => env.WORKOS_API_KEY,
  cache: (env) => env.CACHE,
  login: Login,
  identity: (organizationId, { username }) => ['acme', organizationId, username],
});
```

```ts
// routes/v1/claims.get.ts, with CONNECTION_NOT_FOUND and CONNECTION_REQUIRED in its errors
input: t.Object({ connectionId: t.Optional(ConnectionId), member: MemberId }),
async handler({ env, auth, input, errors }) {
  const own = logins.of(env, auth.organizationId);
  const connection = await own.choose(input.connectionId, errors);
  const sealed = await own.login(connection);
  if (!sealed) {
    throw errors.CONNECTION_NOT_FOUND();
  }
  return await readClaims(sealed.login, input.member);
},
```

- **`choose`** answers the account a call names, or the only one. With several and none named it throws
  `CONNECTION_REQUIRED`, so nobody reads the wrong one. The cache may still hold for a minute an account that was just
  removed: `current(connection.id)` asks WorkOS before anything that must not go on then.
- **`login`** answers only a login whose name, organization and account are the ones asked for. Anything else throws and
  says nothing of what it holds. Its `revision` changes when the login is sealed again: name with it whatever belongs to
  one password, such as a session or a refused sign-in.
- **`verified`** and **`VerifiedLogin`** are the answer of `verifyLogin`, which the service that connects accounts seals as
  it is. `account` is a digest of `identity`, so a new password keeps the account.
- **`opened`** says which connection a login opens, or the key the service would give it, before anyone connects it.
- **A provider without a login** needs `workosConnections` alone, with the same `list`, `choose` and `current`.

WorkOS out of reach answers `UPSTREAM_UNAVAILABLE` after three tries, never that nothing is connected. The log says which
status it answered.

## Keep these properties in code

Each one is a test, not a sentence in a guide.

- **Read only.** A session signs in, opens what the read needs and submits one request. Nothing else is
  sent. Areas where the provider can create or change records are never opened.
- **The login stays with its owner.** The Worker reads the stored credential of the verified
  organization by its exact name, checks it, and never returns or logs it. Only the service that owns
  installations writes it.
- **One try at an uncertain sign-in.** A sign-in that neither clearly succeeded nor clearly failed is
  reported, not repeated: repeating it can lock the provider's account.
- **Logs carry no credential.** Nube logs an error without its attached fields, and a line of your own says stages,
  counts and fixed reasons. Never a credential, a cookie, a header or a page body.
- **Bounded reads.** An upstream response is read as a stream and abandoned past a size limit.
- **An unclear answer is a failure.** Only a correlated, complete answer becomes a result. Anything else
  is a declared error, never an empty success.
- **The provider's name stays inside.** A service that stands in front of a provider can replace it one day, and its
  callers should not notice. Name fields and states for what they are, answer a provider's failure with
  [the error that every integration shares](../reference/standard-errors.md#errors-of-integrations), never its message, and list its names in `forbiddenWords`, as below.
- **No throttle the provider does not ask for.** An organization's normal load can be many reads a
  second. Do not serialize reads or add a rate limit unless the provider documents one.

## Keep the provider's name to yourself

```ts
// nube.config.ts
export default defineConfig({
  origin: 'https://claims.example.com',
  compatibilityDate: '2026-10-27',
  forbiddenWords: ['acme', 'acme cloud'],
});
```

`nube check`, and so `bun run verify`, then refuses a route, an MCP tool or an error that says one, in its description,
its values, its fields or its code: `routes/v1/claims/$claimId.get.ts: says "acme", one of the project's forbiddenWords.`
It reads the contract, not what a provider answers at run time: project each answer field by field.

## Test

- Write each page or answer of the provider as an invented fixture in `tests/support/` and write the
  session and the parser against them. Give every outcome a case: found, none, unresolved, refused
  sign-in, uncertain sign-in and outage.
- Call the API as each kind of caller, with the accounts an organization connected, through `createTestWorkos` of
  `@arbol-ai/nube/testing`. It stands in for WorkOS with no network, as
  [Testing](../../.agents/skills/nube/references/testing.md) shows.
- Pin what other services rely on with a test that reads `/api/openapi.json`, which lists the routes that
  say `openapi: true`: the scopes of each
  operation, the required fields of `verifyLogin` and the fields marked `format: 'password'` or
  `writeOnly`.
- Real records, logins and tokens never enter the repository, a fixture or a log.

### The tests that every integration shares

An agent and a product read every payer in the same way only when each integration answers the same cases alike. `verifyIntegration`, of
`@arbol-ai/nube/testing`, holds those cases. Prepare your service over a portal that does what each one says, and Nube asks it, judges the
answer and says what to answer instead:

```ts
// tests/integration.test.ts
import { it } from 'bun:test';

import { verifyIntegration } from '@arbol-ai/nube/testing';

import { ana, loses, openService, refuses, shows } from './support/service';

it('answers as every integration does', async () => {
  await verifyIntegration({
    person: { documentType: 'CC', documentNumber: '1020304050' },
    active: () => openService({ '/people': shows(ana) }),
    inactive: () => openService({ '/people': shows({ ...ana, Estado: 'RETIRADO' }) }),
    notFound: () => openService({ '/people': shows() }),
    unknownWord: (word) => openService({ '/people': shows({ ...ana, Estado: word }) }),
    unknownField: ({ title, value }) => openService({ '/people': shows({ ...ana, [title]: value }) }),
    blankFields: () => openService({ '/people': shows({ ...ana, Teléfono: '' }) }),
    severalResults: () => openService({ '/people': shows({ ...ana, Tipo: 'TI' }, ana) }),
    portalDown: () => openService({ '/people': refuses(503) }),
    credentialsRefused: () => openService({ '/login': refuses(401) }),
    pageChanged: () => openService({ '/people': () => new Response('<h1>Nuevo portal</h1>') }),
    sessionExpired: () => openService({ '/people': refuses(401, shows(ana)) }),
    passwordUnanswered: () => openService({ '/login': loses }),
    twoOrganizations: () =>
      openService({ '/people': (account) => shows(...(account === 'org_1' ? [ana] : []))() }),
    bookingUnanswered: { doesNotApply: 'It reads, and never books.' },
    sameSlot: { doesNotApply: 'It reads, and never books.' },
  });
});
```

`openService` is yours. It answers `{ ask }`, which calls your route as any caller does and gives its `Response`, and it starts from nothing: no case keeps
a session or a cache of another. The cases that count need one thing more, `passwordsSent`, `askAsAnother`, `bookingsSent` or `bookingsMade`.

| Case                 | The portal                                                | The service answers                                                                               |
| -------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `active`             | Says that it covers the person today                      | `active`                                                                                          |
| `inactive`           | Knows the person, and does not cover them today           | `inactive`, `withdrawn` or another that says why                                                  |
| `notFound`           | Knows nobody with the document                            | `not_found`, or an empty list of authorizations                                                   |
| `unknownWord`        | Says a word that nobody has mapped                        | `custom`, with the word in `payerStatus`. Never `active`                                          |
| `unknownField`       | Shows a field that nobody has mapped                      | The field in `customFields`, under its title                                                      |
| `blankFields`        | Leaves some fields of the person of `active` blank        | Their names in `blankFields`, with no `null` and no empty text                                    |
| `severalResults`     | Lists several people                                      | The one with the document, or `AFFILIATION_UNRESOLVED`                                            |
| `portalDown`         | Does not answer                                           | `UPSTREAM_UNAVAILABLE` or `UPSTREAM_TIMEOUT`                                                      |
| `credentialsRefused` | Refuses the login                                         | `CREDENTIALS_REJECTED`, or `LOGIN_FORM_RETURNED`                                                  |
| `pageChanged`        | Shows a page that the service cannot read                 | `PROVIDER_PROTOCOL_CHANGED`, or another failure that is as true, such as `AFFILIATION_UNRESOLVED` |
| `sessionExpired`     | Forgot the session that the service keeps                 | The person, or `SESSION_EXPIRED` and then the person                                              |
| `passwordUnanswered` | Receives the password, and its answer is lost             | `SIGN_IN_OUTCOME_UNKNOWN`. The next call sends no password and answers `LOGIN_COOLING_DOWN`       |
| `twoOrganizations`   | Knows the person in the account of one organization alone | To the other, what its own account says                                                           |
| `bookingUnanswered`  | Takes the booking, and its answer is lost                 | `OUTCOME_UNKNOWN`, and sends no other                                                             |
| `sameSlot`           | Is asked for one slot three times, twice at once          | One booking, and to the others an error of yours, such as `SLOT_TAKEN`                            |

- **Every case is declared.** One that does not apply says why, and the output shows it. One that is left out does not compile.
- **A portal that fails says nothing of the person.** In `portalDown`, `credentialsRefused` and `pageChanged`, `ask` may give several responses, one for
  each operation that reads the portal. None is `not_found`, an inactive person or an empty list.
- **Everything wrong is said at once**, each with what to answer: `portalDown: the portal did not answer, and the service answered "not_found". Answer
  UPSTREAM_UNAVAILABLE: a failure says what happened, and nothing of the person.`

[`examples/payer`](../../examples/payer/tests/examples.ts) passes them, with the cases of a portal that has no login.

## Count its calls

What a call costs is the billing provider's to say, and not the integration's: it only says that there was one. With
[Autumn](metering.md#autumn):

```ts
// meter.ts
import { autumnMeter } from '@arbol-ai/nube/autumn';
import { defineMeter } from '@arbol-ai/nube/meter';

export default defineMeter({
  features: ['lookups'],
  ...autumnMeter((env) => ({
    secretKey: env.AUTUMN_SECRET_KEY,
    properties: { integration: 'acme' },
  })),
});
```

Each route then says `meter: 'lookups'`. A Preview with no key counts nothing.

## Previews

A build of a Preview is refused until the project declares `environments.preview`: without it, a branch would run with production's
bindings, secrets and issuer, and nobody would have said so. A project with no staging tenant says it there, by
[naming production's own bindings](staging.md#choose-its-data) in `environments.preview.env`. The branch's code then
runs against the same identity provider, credential store and provider as production. It still admits
only tokens issued for its own URL, since the audience a token must carry is the URL the request
reached, so a production token is refused on a Preview. Cloudflare never moves [production routes or custom domains](https://developers.cloudflare.com/workers/previews/resources/)
to a Preview. A project with a staging tenant names that tenant's issuer and stores instead, as
[Deploying](../../.agents/skills/nube/references/delivery.md) describes.

Every call carries a token of an organization that has the integration installed, issued for the
Preview's URL. A coding agent gets it from its environment's secret store, never through chat. The
Preview names its own URL as its OAuth resource, so an MCP client that signs in by itself asks the
provider for a token for that URL, which the provider must accept as an audience.
