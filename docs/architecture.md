# From a route to a running Worker

`nube.config.ts` configures the whole project. Its `defineConfig` returns the configuration Vite+ reads:
the lint and format presets, TanStack Router's and React's plugins for a web app, Nube's own plugin, which
prepares `.nube/`, and Cloudflare's, which builds the Worker. `vite.config.ts` only re-exports it, because
Vite+ finds its configuration under that name. `nube prepare` and the build read the same options and
discover the same project files.

## Concepts

An operation pairs a contract with a handler. HTTP adds a method and path, and MCP a tool
name. Both transports use the same validation and execution pipeline. The project's manifest supplies the generated client and
documentation. Browser code uses a type-only reference to the Worker.

Admission verifies the caller's access token and reads the caller and organization from its
claims. A scope controls entry to the operation. The handler scopes each query to that
organization and any narrower owner.
Give each [recovery](../.agents/skills/nube/references/operations.md) its own error code.

## During a build

1. A project with `index.html` at its root is a web app. Vite builds it with TanStack
   Router and React, and Cloudflare serves the build as static assets without running the Worker:
   Nube does no server-side rendering. The Worker answers first only the paths it owns: the API
   below its base path, the health path, `/.well-known`, `/mcp` and the routes outside a version.
2. Nube discovers operations, folder middleware, tools, routes outside a version and Worker event modules.
   It rejects duplicate routes and conflicting schema names, then writes imports and types
   under `.nube/`.
3. The build reads the application with a stand-in for Worker runtime classes. Module top
   levels must be safe to import without credentials or network access. Open connections
   only inside calls. The project's modules are evaluated as one, and one by one when that throws, to say the file
   and the line of what is wrong. The build checks every rule of the application here, and the Worker it
   bundles does not check them again: Cloudflare gives a Worker
   [one second of CPU to start](https://developers.cloudflare.com/workers/platform/limits/#worker-startup-time), and
   refuses the deployment with error 10021 past it.
4. The application supplies the OpenAPI document of its published routes, operation pages, permission and
   failure inventories, and the data the browser client needs. Vite bundles server and
   browser separately, with one configuration and one instance of each plugin.
   The Worker carries only the code it uses. MCP's own code is in a file that loads with the first call to a
   tool, and a project with no tools has none. The build names the packages of 100 kB or more that the Worker loads each
   time it starts: import one that few requests use, such as a PDF writer, where they use it, with `await import()`.

## Under `vp dev`

The same steps run again when a file the application is made of changes: one of the directories Nube reads, a root module such as
`errors.ts`, or what these import, such as a schema of `lib/`. A new route is served, and the typed client changes, once
the contract passes.

Each command loads the modules of `.nube/` that it prepared itself, from memory: the files hold what the last command
wrote. `nube check` beside `vp dev` writes the ones of production, which admit no development token.

## During a call

HTTP and MCP require a bearer access token, which Nube verifies against the keys its
issuer publishes. Another Worker calls through a Service Binding with a token too. Nube
checks the token's scopes, validates and decodes input, prepares context and runs the matching folder middleware
from outermost to innermost. A failure short-circuits execution.

Nube opens no transaction around a call: a handler that writes to Postgres uses Drizzle's own
`db.transaction`, as the [database guide](guides/database.md#write-in-a-transaction) shows. The output is
checked once against its schema before it is answered; an invalid output answers `INTERNAL_ERROR`, and an
effect whose outcome is uncertain answers `OUTCOME_UNKNOWN`. Logs and traces receive safe metadata.
Only [capture](guides/capture.md) has a destination for explicitly authorized content.

HTTP returns the resource or an RFC 9457 problem. MCP uses its own response format. Both
preserve the failure code. See [wire formats](reference/wire-formats.md).
