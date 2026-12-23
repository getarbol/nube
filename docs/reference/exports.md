# Package entry points

Import from `@arbol-ai/nube`, or from one of its entries for a specific runtime. Each schema below is
also a type of the same name.

## The root, `@arbol-ai/nube`

| What              | Exports                                                                                                                                                                                                                                |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Routes and tools  | `defineHandler`, `defineTool`, `defineMiddleware`, `defineContext`, `defineAuth`, `routeDeclarations`                                                                                                                                  |
| Scopes and tokens | `defineScopes`, `matchesScopes`, `verifyAccessToken`, `principalOf`, `Principal`; the type `ScopeName`                                                                                                                                 |
| Features          | `defineFeatures`, `fromClaims`; the types `FeatureName`, `DefinedFeatures`, `FeatureConfig`, `FeatureResolver`, `FeatureResolveContext`, `FeatureCheck`                                                                                |
| Access            | `defineAccess`; the types `AccessCheck`, `AccessConfig`, `AccessContext`, `AccessEntity`, `AccessProvider`, `AccessRequest`, `AccessRule`, `AccessSearch`, `ResourceName`                                                              |
| Errors            | `defineErrors`, `standardErrors`, `OperationError`, `OperationErrors`, `Failure`, `ok`, `err`, `isResult`, `Result`                                                                                                                    |
| Diagnostics       | `reportUnexpected`, `describeError`, `durableCorrelation`; the types `ErrorDescription`, `DurableCorrelation`, `TelemetryConfig`, `TaskState`                                                                                          |
| Schemas           | `t` (TypeBox), `defineId`                                                                                                                                                                                                              |
| Lists             | `ListQuery`, `List`, `ListLimit`, `listRange`, `listOf`, `sliceList`                                                                                                                                                                   |
| Shared schemas    | `EmailAddress`, `PhoneNumber`, `HttpsUrl`, `HexColor`, `Uuid`, `OrganizationId`, `Timestamp`, `LanguageTag`, `TimeZone`, `Metadata`, `Nullable`, `SignedUrl`, `NamedReference`, `PostalAddress`, `EmptyInput`, `Attachment`, `Deleted` |
| Composition       | `nube`, `createHttpHandler`, `createOpenApi`                                                                                                                                                                                           |

## Entries

| Entry                                                                                            | Exports                                                                                                                                                                          |
| ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/schemas`                                                                                       | The schemas, lists and ids above with no Worker runtime, for code a browser imports; `readSchema`, `checkSchema`, `withDefault`, `withoutSecrets`                                |
| `/client`                                                                                        | `clientFor`, `ClientError`, `formIssues`, `submit`, `whenAccepted`, `oneAtATime`                                                                                                 |
| `/errors`                                                                                        | `defineErrors`, `standardErrors`, `catalog`, `Failure`, `isRequestId`                                                                                                            |
| `/standard-errors`                                                                               | `STANDARD_ERRORS`, the framework's own errors, as plain data                                                                                                                     |
| `/body`                                                                                          | `readJsonBody`, `readJsonResponse`, `readBodyText`, `readBodyBytes`, `isJsonMediaType`                                                                                           |
| [`/fetch`](../guides/calling-services.md)                                                        | `createFetch`, a `fetch` for one service, `UpstreamError`, `publicDestination`, `retryAfterSeconds`                                                                              |
| [`/files`](../guides/files.md)                                                                   | `privateFiles`, links that open one file of R2 until they expire                                                                                                                 |
| [`/workos`](../guides/identity-providers.md#workos)                                              | `workosAuth`, who signs callers in, and [`workosAccess`](../guides/access.md#decide-with-workos), what they reach, with `WorkosAuthSettings`, `WorkosAccessOptions` and `Secret` |
| [`/access/authzen`](../guides/access.md#decide-with-an-authzen-service)                          | `authzenAccess`, `AuthzenOptions`                                                                                                                                                |
| [`/api-key`](../guides/authentication-and-scopes.md#look-up-only-your-own-keys-and-cache-them)   | `apiKey`, `ApiKeyOptions`                                                                                                                                                        |
| [`/auth-jwt`](../guides/authentication-and-scopes.md#require-an-organization-or-certain-clients) | `authJwt`, `verifyAccessToken`, `principalOf`, `AccessTokenPolicy`                                                                                                               |
| [`/cors`](../guides/cors.md)                                                                     | `cors`, `CorsOptions`                                                                                                                                                            |
| [`/webhook`](../guides/webhooks.md)                                                              | `webhook`, for Standard Webhooks and any other signature: `verifyHmacSignature`, `verifyTimestampedSignature`, `verifyStandardWebhook`, `signStandardWebhook` and their failures |
| `/http-paths`                                                                                    | Path rules: `createHttpRouteResolver`, `decodePathParameter`, `operationPathParameters` and others                                                                               |
| `/names`                                                                                         | Names derived from routes: `mcpToolName`, `kebab`, `snake`, `permissionDescription`, `queryKind`                                                                                 |
| `/workers`                                                                                       | `createWorker`, for a Worker composed by hand                                                                                                                                    |
| [`/mcp`](../guides/mcp.md)                                                                       | `mcp()`, the Streamable HTTP transport                                                                                                                                           |
| `/mcp/tasks`                                                                                     | MCP Tasks: `mcpTask`, `attachTasks`, `taskSubscription`, `serveTaskSubscription` and others                                                                                      |
| `/mcp/oauth`                                                                                     | `createMcpOAuth`, an OAuth client for external MCP servers, `McpOAuthError`, and the stored `McpOAuthConnection`, `McpPendingAuthorization` and `McpOAuthGrant`                  |
| `/capture`                                                                                       | `defineCapture`, `CaptureRecord`, `withoutSecrets`                                                                                                                               |
| `/meter`                                                                                         | `defineMeter` and `deliverUsage`, the usage queue's consumer                                                                                                                     |
| `/testing`                                                                                       | `createTestHandler`, `operationScopes`, `operationMatchesScopes`, `verifyContract`                                                                                               |
| `/config`                                                                                        | `defineConfig`, which configures a project in `nube.config.ts`                                                                                                                   |
| `/bind`, `/project`                                                                              | [`bindRoute`, `bindTool`, `bindContext`](../guides/worker-composition.md) and Worker composition for generated code                                                              |
| `/oxlint`, `/oxfmt`                                                                              | Project lint and formatting presets                                                                                                                                              |

No entry wraps the database: a project imports `drizzle-orm`, `pg` and its Hyperdrive binding directly, as
[the database guide](../guides/database.md) shows.

## Generated modules

Generated imports belong to the project. Use `#nube/errors` for `messages` and
`#nube/routes/<folder>` for the handler declaration typed by
[folder middleware](../../.agents/skills/nube/references/routes.md#choose-the-narrowest-place-to-load-data). A
web app also gets `#nube/client` for `createClient` and `Api`. Rebuild these modules with
`nube prepare` whenever the source contract changes.
