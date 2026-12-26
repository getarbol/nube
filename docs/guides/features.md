# Turn features on per organization

A feature is anything an organization has turned on: a plan entitlement, a feature flag, or an integration
it connected, such as a calendar. A route says which features it needs in one line, `requires`, and the
framework asks the question in one place. Your project says where the answer comes from, in `features.ts`.

## Ask the right question

Four different questions decide whether a call may go ahead. Each has its own place:

| Question                                   | Where                                  | Refusal                              |
| ------------------------------------------ | -------------------------------------- | ------------------------------------ |
| Does the token grant this action?          | `permissions` ([scopes](scopes.md))    | 403 `FORBIDDEN`                      |
| Has the organization enabled this feature? | `requires`, this guide                 | 403 `FEATURE_NOT_ENABLED`            |
| Does the organization have spend left?     | `meter` ([metering](metering.md))      | 402 `USAGE_LIMIT_REACHED`            |
| May this caller see this specific record?  | The handler, or your authorization API | Your own `NOTE_NOT_FOUND`, never 403 |

A scope says what a person or agent is allowed to do; a feature says what the organization has. A user with
`Scope.EVENTS_WRITE` in an organization without the calendar sync still cannot sync. Keep the record check in
the handler and answer the record's own "not found", so a caller cannot learn which records exist.

## Name the features in features.ts

`features.ts` at the project's root names each feature once, as an UPPER_SNAKE_CASE enum, and says where the
answer comes from with `resolve`:

```ts
// features.ts
import { defineFeatures, fromClaims } from '@arbol-ai/nube';

/** The features an organization can have enabled, read from the entitlements and flags its token carries. */
export const Feature = defineFeatures({
  features: { ANALYTICS: 'analytics', CALENDAR_SYNC: 'calendar-sync' },
  resolve: fromClaims,
});
```

`Feature.CALENDAR_SYNC` is `'calendar-sync'`, typed as that literal. The project generator joins `Feature` to
the application and types every route's `requires` and every `features.has()` by it, so a misspelled feature
fails to compile. Routes import it through a `#features` alias; add it to `imports` in `package.json` beside
`#auth`:

```json
"imports": {
  "#nube/*": "./.nube/*.ts",
  "#auth": "./auth.ts",
  "#features": "./features.ts",
  "#lib/*": "./lib/*.ts"
}
```

`resolve` receives `{ principal, claims, env, features, signal }`: the verified caller (its `organizationId`,
`actorId`, `actorKind` and `requestId`), the claims of its verified token (empty when there are none), the
Worker's bindings, every slug `features.ts` declares and a signal that aborts when its time to answer ends. It answers the slugs the organization has enabled, at
once or as a promise. A slug `features.ts` does not declare is ignored.

`defineFeatures` refuses, when the module loads, a name that is not UPPER_SNAKE_CASE, a slug that does not
match `^[A-Za-z0-9][\w.:-]{0,63}$`, a slug used twice, an empty list, a `resolve` that is not a function and
any other field. A `features.ts` that does not export `const Feature` is refused when the project is prepared.

### From the token's claims

`fromClaims` combines the string lists in `entitlements` and `feature_flags` on the verified token.
With WorkOS, [Stripe Entitlements](https://workos.com/docs/authkit/add-ons/stripe) and
[Feature Flags](https://workos.com/docs/feature-flags) depend on the environment and grant.
An absent claim grants nothing. A change takes effect on the next token that carries it.

Claims share the token's size. AuthKit, for one, caps the custom claims of an access token at 3,072 bytes. With
many features, or features that change often, answer from a flag service or a lookup instead.

### From a Clerk Billing plan

A [Clerk](clerk.md) session lists the features of the organization's plan, and `organizationFeatures` reads them from its claims.
The token of an application and an API key list none, so ask Clerk for the subscription:

```ts
// features.ts
import { defineFeatures } from '@arbol-ai/nube';
import { organizationFeatures } from '@arbol-ai/nube/clerk';

/** What Clerk answers of a subscription, as far as this service reads it. */
interface Subscription {
  subscription_items: { status: string; plan: { features?: { slug: string }[] } | null }[];
}
/** The states in which a plan still counts. A canceled one lasts until its period ends. */
const COUNTS = new Set(['active', 'canceled']);

/** The features of the plans this service checks, by the slugs they have at Clerk. */
export const Feature = defineFeatures({
  features: { ANALYTICS: 'analytics', CALENDAR_SYNC: 'calendar-sync' },
  async resolve({ principal, claims, env, signal }) {
    // Of all Clerk issues, only a session has a `sid`.
    if (typeof claims.sid === 'string') {
      return organizationFeatures(claims);
    }
    const answer = await fetch(
      `https://api.clerk.com/v1/organizations/${principal.organizationId}/billing/subscription`,
      { headers: { authorization: `Bearer ${env.CLERK_SECRET_KEY}` }, redirect: 'manual', signal }
    );
    if (!answer.ok) {
      throw new TypeError(`Clerk answered ${answer.status} for a subscription.`);
    }
    const { subscription_items: bought } = await answer.json<Subscription>();
    return bought
      .filter(({ status }) => COUNTS.has(status))
      .flatMap(({ plan }) => (plan?.features ?? []).map(({ slug }) => slug));
  },
});
```

Clerk does not document what a `past_due` plan still gives: decide it in `COUNTS`.

### From Auth0

Auth0 [keeps `entitlements` for itself](https://auth0.com/docs/secure/tokens/json-web-tokens/create-custom-claims) and lets an API's
token carry only claims named by a URL, so `fromClaims` reads nothing there. Write the features in the metadata of the
organization, and have a post-login [Action](https://auth0.com/docs/customize/actions) sign them:

```js
exports.onExecutePostLogin = async (event, api) => {
  const { features = '' } = event.organization?.metadata ?? {};
  api.accessToken.setCustomClaim(
    'https://notebook.example.com/features',
    features.split(' ').filter(Boolean)
  );
};
```

```ts
// features.ts
import { defineFeatures } from '@arbol-ai/nube';

export const Feature = defineFeatures({
  features: { ANALYTICS: 'analytics', CALENDAR_SYNC: 'calendar-sync' },
  resolve({ claims }) {
    const enabled = claims['https://notebook.example.com/features'];
    return Array.isArray(enabled) ? enabled.filter((slug) => typeof slug === 'string') : [];
  },
});
```

A machine's token runs another trigger, and lists none until an Action of that one signs them too.

### From Cloudflare Flagship

[Flagship](https://developers.cloudflare.com/flagship/binding/) evaluates flags inside the Worker, with
targeting rules per organization. Bind it as `FLAGS` in the Worker's configuration, as Cloudflare's guide shows,
and type the binding on the global `Env`:

```ts
// features.ts
import { defineFeatures } from '@arbol-ai/nube';

declare global {
  interface Env {
    /** The Flagship app whose flags turn features on per organization. */
    FLAGS: Flagship;
  }
}

/** The features an organization can have enabled, each a boolean flag Flagship evaluates per organization. */
export const Feature = defineFeatures({
  features: { ANALYTICS: 'analytics', CALENDAR_SYNC: 'calendar-sync' },
  async resolve({ env, principal, features }) {
    const context = { organizationId: principal.organizationId };
    const answers = await Promise.all(
      features.map((feature) => env.FLAGS.getBooleanValue(feature, false, context))
    );
    return features.filter((_, index) => answers[index]);
  },
});
```

Target each flag on the `organizationId` attribute. A flag that fails to evaluate answers its default, `false`.

### From an integration the organization connected

An identity provider can attach resources to an organization, such as the integrations it connected. Read
them with plain `fetch` and keep the answer for a short while, so a busy organization does not ask on every
request. The provider and its API below are an example; use your own provider's endpoint:

```ts
// features.ts
import { defineFeatures, fromClaims } from '@arbol-ai/nube';
import type { FeatureResolveContext } from '@arbol-ai/nube';

/** How long an organization's connected integrations are kept before they are read again. */
const CACHE_MILLISECONDS = 60_000;
/** The integrations each organization connected, by organization id, with when to read them again. */
const connected = new Map<string, { slugs: readonly string[]; expires: number }>();

/** One resource the identity provider lists for an organization. */
interface OrganizationResource {
  type: string;
  slug: string;
}

/** The integrations the organization connected, from the identity provider's resources, kept for a minute. */
const connectedIntegrations = async ({
  env,
  principal,
}: FeatureResolveContext): Promise<readonly string[]> => {
  const { organizationId } = principal;
  const cached = connected.get(organizationId);
  if (cached && cached.expires > Date.now()) {
    return cached.slugs;
  }
  const url = `https://identity.example.test/organizations/${encodeURIComponent(organizationId)}/resources?type=integration`;
  const response = await fetch(url, {
    headers: { authorization: `Bearer ${env.IDENTITY_API_KEY}` },
    signal: AbortSignal.timeout(2000),
  });
  if (!response.ok) {
    throw new Error(`The identity provider answered ${response.status}.`);
  }
  const { data } = (await response.json()) as { data: OrganizationResource[] };
  const slugs = data.filter((resource) => resource.type === 'integration').map((resource) => resource.slug);
  connected.set(organizationId, { slugs, expires: Date.now() + CACHE_MILLISECONDS });
  return slugs;
};

/** Plan features come from the token; a connected calendar from the identity provider. */
export const Feature = defineFeatures({
  features: { ANALYTICS: 'analytics', CALENDAR: 'calendar' },
  async resolve(context) {
    const integrations = await connectedIntegrations(context);
    return [...fromClaims(context), ...integrations];
  },
});
```

Declare the key as a secret, `IDENTITY_API_KEY: bindings.secret()` in `env`, as
[Secrets](bindings.md#secrets) describes. The cache lives in one Worker isolate: another
isolate reads the provider again. For a cache all isolates share, keep the answer in Workers KV.

### From your own database

When the product keeps its own settings per organization, `resolve` reads them like any other query, scoped by
`principal.organizationId`, and answers the slugs whose setting is on. Keep the query small and indexed: it
runs before the handler of every call that needs it.

## Require a feature on a route

```ts
// routes/v1/calendar/sync.post.ts
import { defineHandler, t } from '@arbol-ai/nube';

import { Scope } from '#auth';
import { Feature } from '#features';

export default defineHandler({
  description: 'Sync the events of the connected calendar.',
  permissions: [Scope.EVENTS_WRITE],
  requires: Feature.CALENDAR_SYNC,
  mcp: 'sync_calendar',
  output: { synced: t.Boolean({ description: 'Whether the sync ran.' }) },
  handler() {
    return { synced: true };
  },
});
```

`requires` takes one feature or a list, `requires: [Feature.CALENDAR_SYNC, Feature.ANALYTICS]`, and every one
must be enabled. The check runs after the token's scopes and before the input is read, so a refused call never
reaches the handler. The build refuses an empty or repeated list, a feature `features.ts` does not declare
(naming the declared ones) and `requires` in an application without `features.ts`.

## Ask inside a handler

A handler that only changes what it returns asks with `features.has`, beside `auth`, `claims` and `usage`:

```ts
// routes/v1/reports/weekly.get.ts
import { defineHandler, t } from '@arbol-ai/nube';

import { Scope } from '#auth';
import { Feature } from '#features';

export default defineHandler({
  description: 'Summarize the week, with charts when the organization has analytics.',
  permissions: [Scope.REPORTS_READ],
  output: { charts: t.Boolean({ description: 'Whether the summary includes charts.' }) },
  async handler({ features }) {
    const charts = await features.has(Feature.ANALYTICS);
    return { charts };
  },
});
```

`resolve` runs at most once per request, and only when something needs the answer: an operation with
`requires`, a handler that calls `features.has`, or an MCP `tools/list` where a visible tool has `requires` or `unless`,
or a `tools/call` of a name with `unless`.
Every later question of the same request reads the first answer. Without `features.ts`, `features.has`
answers `false`.

## Show the enabled features in the web app

The web app asks the Worker which features are on, so it hides what the organization cannot use. A route
answers them:

```ts
// routes/v1/me/features.get.ts
import { defineHandler, t } from '@arbol-ai/nube';

import { Feature } from '#features';

const EnabledFeatures = t.Object(
  {
    object: t.Literal('enabled_features', { description: 'Always "enabled_features".' }),
    features: t.Array(t.String({ description: 'A feature slug.' }), {
      maxItems: 64,
      description: "The features the caller's organization has enabled.",
    }),
  },
  { $id: 'EnabledFeatures' }
);

export default defineHandler({
  description: "List the features the caller's organization has enabled, so the app shows only those.",
  permissions: false,
  output: EnabledFeatures,
  async handler({ features }) {
    const declared = Object.values(Feature);
    const answers = await Promise.all(declared.map((feature) => features.has(feature)));
    const enabled = declared.filter((_, index) => answers[index]);
    return { object: 'enabled_features', features: enabled };
  },
});
```

Hiding a button is a convenience, not a control: the route that does the work still declares `requires`.

## Agents meet the same rule

Over MCP, `tools/list` leaves out the tools whose `requires` the organization has not all enabled, so an agent
is not offered what it cannot run. If `resolve` fails while listing, those tools are left out and the others
are still listed. `tools/call` selects a tool by its scopes as before, and a call to a tool whose feature is off
answers `FEATURE_NOT_ENABLED` as a tool error, so the agent learns why.

### Offer one tool or another

`unless` is the opposite of `requires` for a tool: an organization with the feature is not offered it. Two tools may then
have one name, when one requires the feature and the other states it in `unless`. An agent finds the same `create_booking` in
every organization, with the input that organization uses:

```ts
// routes/v1/bookings/index.post.ts
mcp: { name: 'create_booking', unless: Feature.MULTIPLE_ROOMS },

// routes/v1/rooms/$roomId/bookings.post.ts
requires: Feature.MULTIPLE_ROOMS,
mcp: 'create_booking',
```

`tools/call` chooses as `tools/list` does. When `resolve` fails, neither is listed, and a call to the name answers
`UPSTREAM_UNAVAILABLE` and runs nothing. The build refuses two tools of one name that an organization could be offered
together. `unless` says what agents are offered, not what a caller may do: the route still answers over HTTP. In
`defineTool`, state `unless` beside `openWorld`.

## The failure

A call whose organization lacks a required feature answers `403` with `FEATURE_NOT_ENABLED`. It is not
retryable: an administrator of the organization enables the feature first. The problem's `features` member,
and the failure's `data.features` over MCP, list the missing slugs:

```json
{
  "type": "urn:nube:problem:nube:feature-not-enabled",
  "status": 403,
  "title": "The organization does not have this feature enabled.",
  "code": "FEATURE_NOT_ENABLED",
  "detail": "The organization has not enabled every feature this operation requires; `features` lists the missing ones. An administrator of the organization can enable them; retrying will not help.",
  "retryable": false,
  "requestId": "0190f1a2-7b3c-7d4e-8f5a-6b7c8d9e0f1a",
  "features": ["calendar-sync"]
}
```

A handler may answer it itself with
`throw errors.FEATURE_NOT_ENABLED({ features: [Feature.ANALYTICS] })`.

`resolve` fails closed: a throw, or an answer that is not a list of strings, answers `503`
`UPSTREAM_UNAVAILABLE`, and an answer that takes over three seconds `504` `UPSTREAM_TIMEOUT`, both retryable.
`resolve` receives that deadline as `signal`, an `AbortSignal.timeout(3000)`: pass it to `fetch`, as in
`fetch(url, { signal })`, so the request is cancelled too. Neither failure enables a feature. The Worker logs `nube.features.resolve_failed` with the request id, the reason
and a safe error name, never the claims.

The OpenAPI document lists `FEATURE_NOT_ENABLED` and `x-requires: ["calendar-sync"]` only on operations that
declare `requires`, and each operation's Markdown reference, `llms.txt` and `.nube/operations/` say which
features it requires.
