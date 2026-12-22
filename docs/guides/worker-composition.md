# Compose a Worker directly

Normally the Vite project generates the Worker. When a service needs its own entrypoint,
import the application builder from `@arbol-ai/nube`, `createWorker` from
`@arbol-ai/nube/workers` and `mcp` from `@arbol-ai/nube/mcp`.

Give the builder a name, namespace, title, version, production origin, token policy and error
catalog. A deployed Worker names its configured origin, and a Worker Preview the origin each request
reached (set `requestOrigin: true` for that when composing directly): the MCP audience is
`<origin>/mcp` and the API's `<origin><basePath>`. Set `tokens.audience` only to pin
the MCP resource to one URL, such as a proxy's that clients reach in its place, and
`tokens.issuer` to the authorization server that signs the access tokens, exactly as their
`iss` claim names it. `tokens.jwksUri`, `tokens.principal` and `tokens.apiKey` take the
place of the project's `nube.config.ts` and `verifier.ts`, as
[authentication and scopes](authentication-and-scopes.md) describes them.

Declare the same `defineHandler` as a file route. Supply the path, method and operation name to
`bindRoute` from `@arbol-ai/nube/config`. For an MCP-only tool, use `defineTool` and
`bindTool(base, tool, 'summarize-notes')`. Bind each declaration to the same base and mount the
results once at module scope.

```ts
import { defineHandler, defineScopes, nube, standardErrors, t } from '@arbol-ai/nube';
import { bindRoute } from '@arbol-ai/nube/bind';

const Scope = defineScopes('notes', { notes: ['read', 'export'] });
const base = nube({
  name: 'notes',
  namespace: 'notes',
  title: 'Notes',
  version: '1',
  origin: 'https://notes.example.com',
  tokens: { issuer: 'https://identity.example.com' },
  errors: standardErrors,
});

const exportFormats = defineHandler({
  description: 'List the available note export formats.',
  permissions: [Scope.NOTES_READ, Scope.NOTES_EXPORT],
  output: { formats: t.Array(t.String()) },
  handler: () => ({ formats: ['csv', 'json'] }),
});

const formats = bindRoute(base, exportFormats, {
  method: 'GET',
  path: '/v1/notes/formats',
  name: 'listExportFormats',
});
const app = base.mount(formats).build();
```

To migrate from `.operation()`, replace `scope` with `permissions`. Several permissions require
**all** by default. To keep the old behavior where either scope was enough, set
`scopeMatch: 'any'` explicitly. Take `input` from the handler argument and return a value, or
`throw errors.CODE()` for an error the contract lists. For a route served over both HTTP and MCP, set `mcp` on that same handler.

With `createWorker(app, { http: { basePath: '/api' } })`, the route answers at
`/api/v1/notes/formats` and accepts tokens for `https://notes.example.com/api`. For
Streamable HTTP, add `transports: [mcp()]` beside `http`, with `mcp` from `@arbol-ai/nube/mcp`. It answers at
`/mcp`, authenticates each request and requires `<namespace>:mcp:use` besides the scopes each operation enforces;
`mcp({ scope: false })` leaves only those. Use `createHttpHandler` to compose only the HTTP surface. Public routes and
[webhooks](webhooks.md) must implement their own authentication and signature checks.

Export your own `WorkerEntrypoint` and Durable Object classes from the Worker's module as they are.
Their methods run outside an operation call; report a failure you catch with `reportUnexpected`.

To call another Nube Worker as the same caller, forward the caller's access token,
`authority.token`, to its HTTP API through a Service Binding's `fetch`, as
[Bindings](bindings.md#other-workers) shows. That Worker verifies the token again. Keep
credentials out of logs, telemetry and exception text.
