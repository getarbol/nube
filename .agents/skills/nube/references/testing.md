# Testing Nube with Bun

## Decide what you need to prove

Follow the project's own instructions first. Read the tasks contained in `verify` before
running it. For a project that removed its suite by design, wait for an explicit request
before adding tests. Report static evidence separately.

| Question | Use | Evidence |
| --- | --- | --- |
| Does the contract compile? | `vp run typecheck` and `vp exec nube check --json` | Generated application, tool names, effects and resolved grants |
| Can the app ship? | `vp run verify` on the starter | Static checks plus a Worker and browser build where applicable |
| Does a pure decision behave correctly? | `bun test tests/permissions.test.ts` | Allowed and refused inputs, boundary cases, deterministic results |
| Does `auth.ts` admit who it should? | `createTestHandler` over `createTestIssuer`, or your provider's own stand-in, without `verify` | The status each kind of caller gets, on tokens really signed |
| Does the Worker behave correctly? | A separately authorized local exercise in [the local workflow](local.md) | A request, response and observed effect with isolated bindings |
| Who can discover a tool? | Authorized local MCP client with two synthetic callers | `tools/list` and `tools/call` agree with the actual access policy |

## Test a generated project

A new project ships with `tests/greetings.test.ts`. Run `bun run test` to prepare the generated
application and execute the suite with file isolation. The test reads the actual operation, its HTTP
contract, the tool name when MCP is enabled and the scope required for admission. The
[contract test template](../assets/greetings.test.ts.template) can also be used in existing MCP projects.

Keep tests in `tests/` outside route discovery and include them in `tsconfig.json`. Import the test API
from `bun:test`. The starter's `bunfig.toml` preloads `@arbol-ai/nube/testing/bun` for the in-process
`cloudflare:workers` stand-in. The generated application can be imported without starting a
Worker. This does not exercise real Durable Object scheduling, network routing,
production storage or your identity provider. Provide explicit fakes at the actual
dependency boundary. Favor a real pure function over a mock. Restore timers and spies after
each case.

To exercise admission in process, serve the API with `createTestHandler` from
`@arbol-ai/nube/testing` and a stand-in for the issuer's signature check. `verify` answers
the claims of each synthetic token, as the issuer would sign them, and admission reads them
exactly as it reads a verified token: the caller from `sub`, `client_id`, `org_id` and
`scope` (or the project's own `principal` in `auth.ts`), then the scope checks. A
token that is not a JWT goes to the project's `apiKey` when `auth.ts` has one, and to `verify`
otherwise, so a synthetic token such as `reader-token` needs no signature. The public `createHttpHandler`, and the handler
`.nube/http.ts` exports, take no `verify`: only a test can replace the issuer.

```ts
import { mcp } from '@arbol-ai/nube/mcp';
import { createTestHandler } from '@arbol-ai/nube/testing';

import { app } from '../.nube/app';
import { worker } from '../.nube/config';

// The claims of a person's access token, as the issuer would sign them.
const reader = {
  sub: 'user_1',
  client_id: 'client_web',
  org_id: 'org_1234567890abcdef',
  scope: 'notebook:notes:read',
};

const handler = createTestHandler(app, {
  ...worker.http,
  transports: [mcp({ scope: false })], // required when the project serves MCP, else omit
  verify: async (token) => (token === 'reader-token' ? reader : null),
});
```

Call it as `handler(request, env)` with `authorization: Bearer reader-token` and explicit
fake bindings.

`verify` takes the place of the issuer and of the project's `accessToken`. An operation that states `credentials` then refuses
a person, since their claims do not say what they presented, unless your `principal` does. To prove whom `auth.ts` admits,
leave `verify` out and sign the tokens: `createTestIssuer` stands in for the issuer, and publishes its key where Nube looks for
it. Never use a real token.

```ts
import { mcp } from '@arbol-ai/nube/mcp';
import { createTestHandler, createTestIssuer } from '@arbol-ai/nube/testing';
import { afterEach, beforeEach, expect, it, vi } from 'bun:test';

import { app } from '../.nube/app';
import { application, worker } from '../.nube/config';

const issuer = createTestIssuer(application.tokens.issuer);
const handler = createTestHandler(app, {
  ...worker.http,
  transports: [mcp({ scope: false })], // as above, when the project serves MCP
});
const env = {}; // the fake bindings the route reads
const reader = {
  sub: 'user_1',
  client_id: 'client_web',
  org_id: 'org_1234567890abcdef',
  aud: `${application.origin}/api`,
  scope: 'notebook:notes:read',
};

beforeEach(() => {
  vi.stubGlobal('fetch', issuer.fetch());
});
afterEach(() => {
  vi.unstubAllGlobals();
});

it.each([
  ['a person who may read', reader, 200],
  ['a person who may not', { ...reader, scope: 'notebook:notes:write' }, 403],
  ['a token for the MCP server', { ...reader, aud: `${application.origin}/mcp` }, 401],
])('answers %s', async (_caller, claims, status) => {
  const headers = { authorization: `Bearer ${issuer.sign(claims)}` };
  const request = new Request(`${application.origin}/api/v1/notes`, { headers });
  expect((await handler(request, env)).status).toBe(status);
});
```

These claims do not say what a person presented either. Where an operation states `credentials`, the `principal` of your
`auth.ts` says it, or the entry of your provider, which its own stand-in tests.

`sign` fills `iss`, `iat` and an `exp` an hour away, unless the claims say otherwise. Its second argument does the same to the
header, such as `{ typ: 'JWT' }`. A project that states `tokens.jwksUri` passes it on: `createTestIssuer(issuer, { jwksUri })`. A
service that `auth.ts` asks about a credential answers in the test too: `issuer.fetch(keyService)`.

When callers sign in with WorkOS, `createTestWorkos` of the same entry stands in for it, over signed tokens. It holds an
organization, a token of every kind of caller `workosAuth` admits, who has which role on what, and the accounts the organization
connected. Your own `auth.ts` and `policy.ts`, the choice of an account and its login from the Vault run as they do in
production, with no network:

```ts
import { createTestHandler, createTestWorkos } from '@arbol-ai/nube/testing';
import { afterEach, beforeEach, expect, it, vi } from 'bun:test';

import { app } from '../.nube/app';
import { application, worker } from '../.nube/config';
import { logins } from '../lib/logins';
import { acmePortal } from './support/portal';

const { origin, tokens } = application;
const handler = createTestHandler(app, worker.http);
let workos: ReturnType<typeof createTestWorkos>;
beforeEach(() => {
  workos = createTestWorkos({ issuer: tokens.issuer, origin, permissions: ['acme:claims:read'] });
  // WorkOS answers its own requests, and the invented portal every other.
  vi.stubGlobal('fetch', workos.fetch(acmePortal));
});
afterEach(() => vi.unstubAllGlobals());

it('asks which account when the organization connected two', async () => {
  await workos.connect(logins, { username: 'ana', password: 'invented' });
  await workos.connect(logins, { username: 'eva', password: 'invented' });
  const headers = { authorization: `Bearer ${workos.tokens.session}` };
  const request = new Request(`${origin}/api/v1/claims`, { headers });
  expect((await handler(request, workos.env)).status).toBe(409);
});
```

`workos.tokens` has a `session`, a `consent`, a `machine`, an `organizationKey` and a `userKey`. A consent is for the HTTP API,
unless you name another `audience`, such as `${origin}/mcp`. `workos.createSession('user_ANA')` is the session of anybody else, and
`roles`, `workos.register` and `workos.grant` say what each may open, as
[Check it](https://github.com/getarbol/nube/blob/main/docs/guides/access.md#check-it) shows. `workos.asked` lists what WorkOS was
asked, who calls included, and `workos.outage.isDown = true` makes it stop answering. Its handler takes no `verify`: a session is
admitted as one only by your own `auth.ts`.

When callers sign in with Auth0, `createTestAuth0` stands in for it and for Auth0 FGA, over signed tokens: a `session`, a `consent`
and a `machine`, and `auth0.env` with what `auth.ts` and `policy.ts` read. `auth0.createSession('auth0|ANA')` is the session of
anybody else, and `roles`, `auth0.register` and `auth0.grant` say what each may open. It does not read your authorization model:
`roles` states what each role lets people do. The whole test is in
[Auth0](https://github.com/getarbol/nube/blob/main/docs/guides/auth0.md#test-it).

When callers sign in with Clerk, `createTestClerk` stands in for it, over signed tokens: a `session`, a `consent` and an
`organizationKey`, all with the scopes you give it, and `clerk.env` with the secret key `auth.ts` reads. A session lives a
minute, so write `clerk.tokens.session` where the test sends it, never once for the whole file. The whole test is in
[Clerk](https://github.com/getarbol/nube/blob/main/docs/guides/clerk.md#test-it).

## Test an integration with a payer

`verifyIntegration`, of the same entry, asks every integration the same cases and judges the answers: a person who is covered, one who is not, nobody, a word and a field that nobody has mapped, a portal that
is down, a page that changed, a session that ended, a password or a booking whose answer was lost, two organizations. Prepare the service over an invented portal that does what each case says. One that does not apply
says why, `{ doesNotApply: 'The portal asks for no login.' }`, and the output shows it: never leave a case that applies out of the test. The whole test is in
[The tests that every integration shares](https://github.com/getarbol/nube/blob/main/docs/guides/provider-integrations.md#the-tests-that-every-integration-shares).

A service with its own copy of the rule for the number of a document tests it against `documentCases`, each with its `document` and the `clean` one it answers.

## Choose a command when tests are allowed

| Goal | Command |
| --- | --- |
| Run once | `bun test` |
| Watch one file while editing | `bun test --watch tests/greetings.test.ts` |
| Run just the missing-grant scenario | `bun test tests/greetings.test.ts -t 'requires the greeting grant'` |
| Run the suite, locally or in CI | `bun test` |
| Collect coverage with an approved, installed provider | `bun test --coverage` |

Run `bun run test` once to prepare the app before using focused or watch commands. Bun collects coverage directly.

## Extend coverage around product risk

- **Authorization.** Try a caller with no permissions, only one required grant, all grants,
  an explicit alternative, the wrong organization and a revoked installation. A refusal
  must precede the first sensitive read or external charge.
- **Effect.** Supply a synthetic receipt and replay the same operation. Record the number
  of provider calls. Distinguish an uncertain outcome from a confirmed failure.
- **Recovery.** Assert the stable code, safe text, status and retry behavior. Verify a
  provider exception cannot leak its body through errors or telemetry.
- **Isolation.** Use fixtures scoped to one case, fail on unplanned network access and
  never reuse live credentials. Exercise replay and revocation with controlled time.

If the suite cannot resolve `.nube/app.ts`, prepare the correct mode first. If the
scope list is unexpected, compare the operation's `permissions`, the names in `auth.ts` and
`.nube/permissions.md` before editing the expectation.
If a test passes locally and fails on the Worker, identify which platform behavior the
stand-in cannot reproduce and check that boundary in an authorized isolated environment.
