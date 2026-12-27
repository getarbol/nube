# Previews and staging

A Preview is one branch of the project, running on Cloudflare at an address of its own:
`https://<branch>-<worker>.<subdomain>.workers.dev`. It is where a change is tried before production: its API, its MCP server and
its web app all answer there.

```ts
// nube.config.ts
environments: { preview: {} },
```

That turns Previews on, and [Workers Builds](../../.agents/skills/nube/references/delivery.md#previews) deploys one for each branch and
writes its address in the pull request.

## Choose its data

A Preview has the stores that `environments.preview.env` names for it, which every branch shares. The build refuses a binding that would
reach production's data, and [a store that names none](bindings.md#bindings-per-environment), until the project says which one the Preview uses. To try a branch with production's data, name the same binding in both places:

```ts
// nube.config.ts
const DATABASE = bindings.hyperdrive({ id: '<production Hyperdrive id>' });
const REPORTS = bindings.r2({ name: 'clinic-reports' });

export default defineConfig({
  origin: 'https://clinic.example.com',
  compatibilityDate: '2026-12-21',
  env: { DATABASE, REPORTS },
  // The Preview reads and writes production's data.
  environments: { preview: { env: { DATABASE, REPORTS } } },
});
```

Then what the branch writes, sends or deletes is real, for every organization in that database:

- **Give it a role that only reads** when the branch needs only to show data: a second Hyperdrive configuration with a read-only login.
- **Run no migration from a branch.** Production's code reads the same tables.
- **Turn off what reaches people or money**: `EMAIL: false`, and [`enabled`](metering.md#start-with-meterts) in `meter.ts`.
- **Close its address**: a `workers.dev` Preview is public. Its API and MCP refuse a caller without a credential, and
  [Cloudflare Access](https://developers.cloudflare.com/workers/previews/#access-control) also closes the page.

### Use production's object

A Preview's Durable Objects are its own and start empty. When the branch has to use the one that is running, such as the session of a
payer's portal, state the binding in the Preview and it uses production's:

```ts
environments: {
  preview: {
    env: { PORTAL_SESSION: bindings.durableObject({ worker: 'payer', exportName: 'PortalSession' }) },
  },
},
```

The routes run the branch's code and the object runs production's, so a change to `durable-objects/` is not tried there. Let what the
object answers only grow, and a branch works in its Preview before production has it.

### Try a container

Cloudflare deploys no container with `schedulingPolicy: 'durable-object'` to a Preview. Give it a named environment, a whole Worker
that a person puts up and takes down, since a container costs money while it runs:

```ts
environments: {
  dev: {
    containers: [devPortal],
    exports: { Portal: exports.durableObject({ storage: 'sqlite', container: devPortal }) },
    env: { DATABASE },
  },
},
```

```sh
vp build --mode dev && cf deploy --prebuilt --mode dev
cf workers delete payer-dev --delete-containers
```

- **Let it build the Dockerfile, and production name a published image** by its digest. See
  [Deploy with Workers Builds](../../.agents/skills/nube/references/delivery.md#deploy-with-workers-builds).
- **Give the container a name of its own**, `payer-dev-portal`: with production's, the deployment would replace it.
- **Never deploy it from the Workers Builds of production's Worker.** They
  [put it on production](https://developers.cloudflare.com/containers/guides/deploy/), whatever the mode says.

A Preview runs no cron, consumes no queue and has no Workflow. To exercise those, declare a named environment such as
`staging`, which is a whole Worker.

## Call it

| Credential                                                                                       | On a Preview                                                                                    |
| ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| An API key                                                                                       | Works as in production, on the API and on MCP: it names no address                              |
| [A machine's token](workos.md#let-machines-call), of WorkOS                                      | Works as in production, on the API and on MCP: it names WorkOS's environment and not an address |
| A machine's token of [an issuer of its own](identity-providers.md#use-a-separate-machine-issuer) | On the API, once `environments.preview.tokens.machine` states the policy                        |
| An application a person allowed, by OAuth                                                        | Only when the provider issues tokens for the Preview's own `/mcp` or `/api`                     |
| A person signed in to the web app                                                                | Only when the provider takes the Preview's address to return to                                 |

So an API key or a machine is what tries a branch, and an agent that sends either in its `authorization` header uses its MCP server:

```sh
PREVIEW=https://feature-x-clinic.acme.workers.dev
curl "$PREVIEW/api/v1/patients" -H "authorization: Bearer $API_KEY"
curl "$PREVIEW/mcp" -H "authorization: Bearer $API_KEY" -H 'content-type: application/json' \
  -H 'accept: application/json, text/event-stream' -d '{ "jsonrpc": "2.0", "id": 1, "method": "tools/list" }'
```

OAuth needs addresses the provider can know beforehand. A Preview's is new for each branch, and WorkOS takes a
[wildcard](https://workos.com/docs/sso/redirect-uris/wildcard-characters) only below a domain of your own, never below `workers.dev`:
serve Previews from such a domain, or sign in at a `staging` with an `origin` of its own.

A call from a Preview to another service [reaches the deployed one](bindings.md#from-a-preview).

## Test a release in isolation

Use synthetic users and records. Keep provider credentials in a protected local file or a CI secret.
Keep bearer tokens in memory. Record status codes and comparisons without recording token contents.
A passing local build covers the package. The checks below also exercise the deployed services.

### Build the candidate

Run `bun run verify` and `bun run test`. Verification installs the packed framework in a new
starter, imports the public entries and builds a Preview. To test that same package in a separate
fixture, pack it from `packages/nube` with `bun pm pack` and install the archive in the fixture.

1. Create two Workers with new names, a test gateway and a notes API. Give the gateway a
   [Service Binding](bindings.md#other-workers) to the deployed notes API. Confirm that neither
   Worker has a production domain, route, secret, storage binding or trigger.
2. Start with an empty Neon project. Create separate staging and Preview branches and a
   [Hyperdrive binding](database.md) per branch. Restrict each database login to the test tables.
   Seed a different marker in each branch and a second tenant in both. Check the generated
   Worker configuration before uploading anything.
3. Add a named Preview, a test rate limiter and separate usage and dead-letter queues. Follow
   the [deployment guide](../../.agents/skills/nube/references/delivery.md), which builds it with
   `vp build --mode preview`. Inspect `buildContext.isPreview` and the actual binding IDs. A CLI dry run alone cannot prove where the build will read data.

### Exercise the boundary

| Check                     | Expected observation                                                                                                                                                                                         |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Host and data             | Each OpenAPI server URL uses its own host. Each authorized read returns that branch's marker and only that tenant's rows.                                                                                    |
| Opaque key                | An unknown key gets 401. An authenticated key without the scope gets 403. A scoped key gets 200. A gateway never forwards the opaque key as a JWT.                                                           |
| [Browser access](cors.md) | Preflight a registered method with Authorization. A listed origin gets 204. An unlisted origin gets 403. Check Origin in Vary and inspect headers on 401 as well as 200.                                     |
| [Webhook](webhooks.md)    | Sign the exact bytes of a POST. Change a byte without signing again. Only the original calls the handler.                                                                                                    |
| Download                  | Read a multi-chunk UTF-8 body and compare its bytes and Content-Length.                                                                                                                                      |
| [MCP](mcp.md)             | Send three identical calls with distinct JSON-RPC ids. Confirm three structured results. Observe 429 and Retry-After under sustained load. The binding has approximate counters per location.                |
| [Metering](metering.md)   | Match three distinct event ids to capture for the same request. Fail the test consumer once after recording the ids. Redelivery must reuse the ids. Remove the injected failure and verify a clean delivery. |

### Verify issued grants

Use a dedicated identity sandbox. Match the workspace, project and client ID against the issuer
and signing keys configured on both Workers. In [WorkOS](workos.md), the
[JWT template](https://workos.com/docs/authkit/jwt-templates), flag targeting, test user and
[resource type](https://workos.com/docs/fga/resource-types) must belong to the environment
that issues the session. Two environments can share a name. Check the client ID before writing.

- **User session.** Sign in as a synthetic user. Verify the JWT against the issuer's JWKS and
  match the subject and organization to an active membership. Check the read permission and
  applicable entitlements. Toggle a flag for the test organization and issue a fresh token for
  each state. Restore the flag. A template preview alone cannot establish what the issuer signed.
- **Forwarding.** Send one signed token naming both API audiences through the gateway. Check
  the receiver's status separately and verify the tenant marker. Repeat with a token from the
  same issuer naming only the gateway. The gateway should admit it and the receiver should
  return 401. An unrelated Preview should reject both tokens. If the grant also names the MCP
  audience, call the tool and check its structured result against the same tenant.
- **Resource access.** Create two notes in the user's organization and one in another. Start
  with a membership that cannot read either local note. Assign a resource role on the first
  note and verify that only this note becomes readable. Remove the assignment even if a check
  fails. Using the original session, check that access is gone. Record this separately from
  tests of an organization role combined with database row filters. A missing resource type or
  an unavailable policy service cannot establish a denial.
- **Machine client.** Inspect the actual audience and scopes from `client_credentials`. Validate
  the exact issuer, signature, audience, tenant and allowed client. An environment client ID
  alone does not satisfy a Worker URL audience. With [a dedicated machine policy](identity-providers.md#use-a-separate-machine-issuer),
  exercise the registered API route and the same call through the gateway. Expect 200 for the
  bound client, 401 for another application and 403 for a bound client missing its scope.
  Verify that a user-only route, MCP and a Preview without its own policy still refuse it.
- **Organization key.** Enable the relevant permissions for API keys at the issuer before
  granting them. Check the owner and the permissions the validation endpoint actually returns.

Remove test-only endpoints and revoke disposable credentials after exercising them. When the
review ends, retire the dedicated test infrastructure according to the project's retention plan.
