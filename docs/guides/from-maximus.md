# Move a service from Maximus

Maximus keeps being maintained, so no service has to move by a date. New services start with Nube, and an existing one
moves when it suits its owner. This is what stays the same meanwhile, what to edit and what to look at twice.

## Both kinds live together

A caller cannot tell which one answers. Both publish OpenAPI 3.1 with the same `oauth2` and `apiKey` credentials, so a
gateway that joins several services, and the SDK, CLI and MCP server generated from it, read them side by side. Both
accept the same tokens, so one may call the other with its caller's own.

Move one service at a time, starting with the one that has the fewest routes. Its contract is what must not change:

- **Paths, `operationId` and scopes** stay as they are. State `operationId` where Maximus derived another name.
- **Lists keep their shape.** Nube's [house style](../../.agents/skills/nube/references/conventions.md) pages with
  `startingAfter`. A list that
  already pages with a `cursor` keeps its input and output schemas: they are the route's own.
- **Tools** keep their texts. Where `nube check` asks for descriptions a published tool never had, state
  `undescribedFields: true` in that operation.
- **Webhooks** stay at the address each provider calls: `routes/api/webhooks/payments.post.ts` answers
  `POST /api/webhooks/payments`.
- **Errors** are RFC 9457 problems in both, with the same `code`. A client generated from the OpenAPI document may know them
  by their `type`, which Nube starts with a URN. Keep the addresses your installed clients have:

  ```ts
  // nube.config.ts
  problemTypes: {
    standard: 'https://docs.example.com/problems/maximus/',
    project: 'https://docs.example.com/problems/notebook/',
  },
  ```

## Edit

| In Maximus                                                                     | In Nube                                                                      |
| ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| `maximus({ … })` in `vite.config.ts`                                           | [`defineConfig({ … })`](../reference/configuration.md) in `nube.config.ts`   |
| `WORKOS_*` bindings the framework read                                         | `tokens.issuer` and [`workosAuth`](workos.md#admit-callers) in `verifier.ts` |
| `workos-permissions.json`                                                      | `defineScopes` and `defineRoles` in `auth.ts`                                |
| `maximus prepare --workos`                                                     | [`nube roles --workos`](workos.md#create-the-permissions-and-the-roles)      |
| `defineHandler(handler, contract)`                                             | `defineHandler({ …contract, handler })`                                      |
| `permissions: ['NOTES_READ']`                                                  | `permissions: [Scope.NOTES_READ]`                                            |
| `failures: ['NOTE_LOCKED']`, `return fail('NOTE_LOCKED')`                      | `errors: ['NOTE_LOCKED']`, `throw errors.NOTE_LOCKED()`                      |
| Published unless `visibility: 'internal'`                                      | Published when it says `openapi: true`                                       |
| A second contract for callers of a former address                              | [A file that exports the route it became](api-first.md#move-a-route)         |
| `workos` in the handler                                                        | `new WorkOS(…)` from `@workos-inc/node` in `context.ts`                      |
| `pages/status.ts`                                                              | `routes/status.get.ts`                                                       |
| `FailureSchema`, `OrganizationIdSchema`                                        | `Failure`, `OrganizationId`: a schema has the name of its type               |
| `LiteralUnion`, `StrictObject`, `refineSchema`, `transformSchema` and the like | TypeBox's own `t.Enum`, `t.Object`, `t.Refine` and `t.Codec`                 |
| `inputSchema(schema)`                                                          | `schema`                                                                     |
| `defaultSchema`, `sharedScopes`                                                | `withDefault`, `externalScopes`                                              |
| `secretsStore: id` and `storeSecret()` for each secret                         | `secretsStore: { id, secrets: ['PAYMENTS_KEY'] }`                            |

## Look at twice

- **A `return fail()` inside a `try`.** It is a `throw` now, so the `catch` beside it takes it: a `RATE_LIMITED` becomes
  whatever that `catch` answers. Move the check out of the `try`, or catch only the call that can fail:

  ```ts
  const limit = await env.API_RATE_LIMIT.limit({ key }).catch(() => {
    throw errors.UPSTREAM_UNAVAILABLE();
  });
  if (!limit.success) {
    throw errors.RATE_LIMITED();
  }
  ```

- **A route without `openapi: true`** still answers, and leaves the gateway, the SDK and the CLI. `nube check` counts
  the routes in OpenAPI.
- **An API without a base path** shares its audience with MCP, so an application a person allowed for MCP may call it
  too. Keep `/api`, or list the applications in `connect.clients`.
- **Logs and traces.** Copy `observability` whole. A service that keeps personal data out of its logs must not start
  tracing the URLs it fetches because the option was left behind.
- **Durable Objects** keep their data under the same Worker name. A task store
  [declares its rename](durable-objects.md#upgrade-a-task-store).

## Check it

1. `nube check` and `tsc` name what is left, file by file.
2. Compare `.nube/openapi.json` with the document the service publishes today: its paths, `operationId`s, scopes,
   inputs and outputs are equal. Two things are written another way and are the same in a call: a file a route answers is
   `*/*`, where it was `application/octet-stream`, and a map holds its values in `additionalProperties`, where it was
   `patternProperties`. Every object says `additionalProperties: false`:
   [it admits the fields it declares](schemas-and-validation.md#what-an-object-admits) and no other.
3. Generate the SDK and the CLI from the joined document with the new one in it, before deploying.
4. Deploy it to an [environment apart](staging.md), and call it with each credential it must admit and one it must not.
