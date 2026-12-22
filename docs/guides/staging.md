# Test a release in isolation

Use synthetic users and records. Keep provider credentials in a protected local file or a CI secret.
Keep bearer tokens in memory. Record status codes and comparisons without recording token contents.
A passing local build covers the package. The checks below also exercise the deployed services.

## Build the candidate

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
   the [deployment guide](../../.agents/skills/nube/references/delivery.md). Set
   `CLOUDFLARE_PREVIEW_BUILD=true` for the Preview build. Inspect `buildContext.isPreview`
   and the actual binding IDs. A CLI dry run alone cannot prove where the build will read data.

## Exercise the boundary

| Check                                                     | Expected observation                                                                                                                                                                                             |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Host and data                                             | Each OpenAPI server URL uses its own host. Each authorized read returns that branch's marker and only that tenant's rows.                                                                                        |
| Opaque key                                                | An unknown key gets 401. An authenticated key without the scope gets 403. A scoped key gets 200. A gateway never forwards the opaque key as a JWT.                                                               |
| [Browser access](cors.md)                                 | Preflight a registered method with Authorization. A listed origin gets 204. An unlisted origin gets 403. Check Origin in Vary and inspect headers on 401 as well as 200.                                         |
| [Webhook](webhooks.md)                                    | Sign the exact bytes of a POST. Change a byte without signing again. Only the original calls the handler.                                                                                                        |
| Download                                                  | Read a multi-chunk UTF-8 body and compare its bytes and Content-Length.                                                                                                                                          |
| [MCP](mcp.md)                                             | Send three identical calls with distinct JSON-RPC ids. Confirm three structured results. Observe 429 and Retry-After under sustained load. The binding has approximate counters per location.                    |
| [Metering](metering.md)                                   | Match three distinct event ids to capture for the same request. Fail the test consumer once after recording the ids. Redelivery must reuse the ids. Remove the injected failure and verify a clean delivery.     |
| [Task migration](durable-objects.md#upgrade-a-task-store) | In a disposable namespace, seed tasks under the old class. Rename the class. Verify the owner can read a compatible record, a different actor cannot, and restricted legacy records cannot be read or cancelled. |

## Verify issued grants

Use a dedicated identity sandbox. Match the workspace, project and client ID against the issuer
and signing keys configured on both Workers. In [WorkOS](identity-providers.md#workos), the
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
