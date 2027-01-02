# Project structure and code review

## Choose a shape

Start from the installed Nube starter. For an agent-facing API use `--no-web` and keep MCP.
For an integration with a payer use `--payer`, and `--authorizations` when it also lists them: see [integrations](integrations.md#an-integration-with-a-payer).
For a dashboard include the web template. A private HTTP owner reached over a Service Binding
can use `--no-web --no-mcp` when its caller is explicitly responsible for the agent interface.
A queue-only Worker can use a native handler without exposing an HTTP business API.
Keep every app of a product in one Bun and Vite+ workspace: a folder of `apps/` for each Worker, code they share in
`packages/`, and the tools, lint, hooks and CI once at the root. `bun create nube apps/<name>` adds an app. An app never
imports another; it calls it over a Service Binding. See the
[monorepo guide](https://github.com/getarbol/nube/blob/main/docs/guides/monorepo.md). Below, one app:

```text
notebook/
  package.json                 imports, pinned dependencies and short tool commands
  tsconfig.json
  nube.config.ts               the whole configuration: origin, token issuer, bindings and named environments
  vite.config.ts               one line that re-exports nube.config.ts, which Vite Plus looks for
  .vite-hooks/pre-commit       vp staged
  README.md                    purpose, usage, configuration and verification
  docs/                        access policy, protocols and operating procedures
  context.ts                   resources common to admitted operations
  auth.ts                      who enters (defineAuth, its default export) and the scope names routes import as #auth
  features.ts                  optional features an organization enables (defineFeatures), imported as #features
  policy.ts                    optional resources whose access is decided one by one, their roles, and who decides (definePolicy)
  errors.ts                    domain codes and translations
  database/                    schema.ts, relations.ts, index.ts and migrations if used
  lib/
    context.ts                 what a function of lib/ takes from its route
    notes/
      schemas.ts               the contract: Note, Notes, CreateNote, ListNotes
      notes.ts                 a function for each operation, and what other resources ask of it
    provider/                  upstream client, parser and safe failure translation
  routes/v1/notes/
    index.get.ts               list
    index.post.ts              create
    $noteId/
      _middleware.ts           tenant-scoped parent shared by children
      index.get.ts             get
      index.patch.ts           update
  routes/hooks/lab-results.post.ts  a signed webhook, at /hooks/lab-results and outside the API
  mcp/
    instructions.md            server rules for agents
    guides/find-notes.md       public workflow guidance
  durable-objects/             one file per class, bound as env.<FILE_NAME>
  workflows/                   one file per Cloudflare Workflow, bound the same way
  queues/                      queue consumers, whose queue env.<FILE_NAME> sends to
  crons/                       schedule handlers
  email/                       a handler per address
  env.d.ts                     optional types of another Worker's entrypoint
  index.html                   browser shell when a web app exists
  public/_headers              response headers of the web app's static assets
  app/
    main.tsx                   API client, query cache and router, one of each for the person signed in
    auth.tsx                   who signs people in: the only file that knows the identity provider
    page-error.tsx             what stands in the place of a page that failed
    routeTree.gen.ts           written by the router plugin
    routes/__root.tsx
    routes/notes/$id.tsx
    features/notes/
```

Create the parts that have work to do. Keep private imports and migrations out of public discovery.
Everything HTTP is in `routes/`: the API below `v1/`, and outside it what answers a caller without a token of yours, such
as `routes/hooks/lab-results.post.ts` for a signed webhook. Use `entrypoints/` for a named
Worker binding with a real caller, `mcp/` for intentional discovery and `email/` for inbound mail.
Remove an unused starter landing page after checking its consumers and health path.
Do not add a dashboard, a login page or an HTTP admin endpoint to demonstrate a backend.

Keep `public/` for static files. Add `capture.ts` only for an authorized destination.
Use `#auth`, `#features`, `#lib/*` and `#nube/*` for the project's scope names, features,
domain and generated modules. Nube joins the default export of `auth.ts` and `features.ts`'s
`Feature` to the application. Commit the sources and lockfile.
Ignore `.nube/`, `.cloudflare/`, `.dev.vars*` and `.env*`. The web starter tracks
`app/routeTree.gen.ts`, which the router plugin rewrites. A `.dev` module joins local
development. A `.prod` module joins production builds. A parenthesized route group does not add
a segment to the HTTP path.

## Where should a change live?

| Decision | Owner |
| --- | --- |
| Which caller enters, parameters, response, errors and rate limits | Operation contract and Nube |
| Resources needed on every admitted request | `context.ts` |
| Same parent and denial for a route family | Nearest folder middleware |
| What an operation of a resource does | [Its function in the folder of the resource](#divide-by-resource) |
| One short check of a route about no resource, such as `/v1/me` | Its handler |
| A reusable rule, projection or provider protocol | Named module in `lib/` |
| Cross-product framework behavior | Existing Nube entry or a reviewed framework change |
| Runtime state, credentials and deployment bindings | Owning Worker and managed service |

### Divide by resource

A resource has a folder in `lib/`. `nube gen route` writes it with its first route, and adds to it with each later one:

| File | What it holds |
| --- | --- |
| `lib/notes/schemas.ts` | The contract: `NoteId`, `Note`, `CreateNote`, `ListNotes`. Each is a schema and a type of one name |
| `lib/notes/notes.ts` | One function for each operation, `createNote`, each with its own queries |
| `routes/v1/notes/index.post.ts` | The description, permissions, input, output and errors, and a handler that calls that function |

Split `notes.ts` when it holds two subjects that a reader would look for apart, such as `search.ts`, and never by layer: no
folder of repositories, services or mappers. Other resources reach it through its functions, never its tables.

A function takes Nube's `Context`: all that a handler receives, with what your `context.ts` prepares, less the input. It throws its
own errors, by name, and TypeScript refuses a route that calls it and does not declare them:

```ts
// lib/notes/notes.ts
import type { Context } from '@arbol-ai/nube';

import type { Note, NoteId } from './schemas';

export const getNote = async ({ auth, env, errors }: Context<'NOTE_NOT_FOUND'>, noteId: NoteId): Promise<Note> => {
  const note = await env.NOTEBOOK.getByName(auth.organizationId).note(noteId);
  if (!note) {
    throw errors.NOTE_NOT_FOUND();
  }
  return note;
};
```

```ts
// routes/v1/notes/$noteId/index.get.ts
errors: ['NOTE_NOT_FOUND'], // without it, the next line does not compile
handler: ({ input, ...context }) => getNote(context, input.noteId),
```

A function that a Workflow or a cron calls too takes only what it uses, `{ env }: Pick<Context, 'env'>`, since neither has a caller.
A resource that is one file, `lib/notes.ts`, stays one: the command adds to it until you divide it.

[`examples/clinic`](https://github.com/getarbol/nube/tree/main/examples) is divided so.

Use a standard and existing Nube or Web APIs first. Prefer native Cloudflare facilities
for infrastructure. For an external protocol, check the official SDK or a maintained package
before writing a client. Inspect dependency declarations, Workers compatibility, browser imports,
bundle cost, licensing, maintenance and what data would leave the Worker. A library for parsing
an established format can replace a fragile parser. A dependency for a three-line domain rule
usually obscures its owner. Explain custom infrastructure and sensitive data flows in the PR.

## Read it as a maintainer

- Make the route read in execution order. Name each decision. Give an awaited call its own
  statement and a meaningful result. Return on a refusal before fetching the next dependency.
- Keep the domain noun in the path and the action in the function. Prefer `getNote` and
  `listNotes` to a map of anonymous handlers. Use kebab-case files, camelCase methods and JSON,
  PascalCase types and components, uppercase error codes and stable constants.
- Extract when a function starts mixing policy, protocol and persistence. Preserve the few
  repeated lines that show which organization, grant or transaction a call uses. Avoid generic
  factories, catch-all utility files, barrels and forwarding wrappers around an SDK.
- Document exported boundaries and the reason for unusual consent, locking, retry, billing or
  redaction decisions. Delete stale historical comments when the behavior changes.

## Documentation to leave with a feature

A README should let a new maintainer find the entry point, start locally, tell public settings
from runtime secrets, run the safe checks and find the release owner. Show a synthetic request,
the successful meaning, how absence differs from failure, and the recovery path.
Keep descriptions of fields and operations in their schemas. Link to them from a domain guide.

For a sensitive integration, document who enrolls and revokes, the credential matrix,
per-request checks, storage keys and retention, external effects and rollback. Record which
consumer depends on each externally visible ID. Put narrowly scoped agent instructions beside
the product and link the packaged skill. Keep a single source of truth for each rule.
