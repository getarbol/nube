# Changelog

Notable changes to Nube, newest first. `@arbol-ai/nube` and `create-nube` are released
together at one version. Dates are the dates of the release commits.

## Unreleased

- `bun create nube acme-insurer --payer` makes an integration with a payer: the lookup of an affiliation as an API and as an MCP tool, its permissions, the tests that every
  integration shares and an `AGENTS.md` with the rules. `--authorizations` adds what the payer authorized. Three files are left to write, and until they are, `bun run verify`
  fails and names each. Nothing changes in a project made without it. See [Build a provider integration](docs/guides/provider-integrations.md#start).
- Added, `@arbol-ai/nube/autumn`: `autumnMeter` is the meter of a `meter.ts` whose usage [Autumn](https://useautumn.com) counts, in place of a `send` and a `check` written by hand. It waits
  until Autumn has applied each event, registers an organization that Autumn does not know, and counts an event once. See [Autumn](docs/guides/metering.md#autumn).
  A `meter.ts` of your own that asks for version 2.5 or later of its API should send `async: false`: without it Autumn answers before it has counted anything.
- `portalSession` loads `tough-cookie` with the first visit, so a Worker starts without its list of public domains. Until that visit `cookies()` answers what you gave, and
  `cookies` that are not a cookie jar are refused in it, and not when the session is made.
- `ABSENT`, `REQUIRED` and `fixed`, of `/fhir`, write the rules of a profile of your own. See [Add a country](docs/guides/interoperability.md#add-a-country).
- **`withoutSecrets`, and so capture, could keep a field marked `secret: true`** when its schema is written by hand with `t.Unsafe` in keywords that `t` has no function for: `prefixItems`,
  `contains`, `if`/`then`/`else`, `dependentSchemas`, `unevaluatedItems` and `unevaluatedProperties`. A position of `prefixItems` is now left out as that of a `t.Tuple` is. A secret in any of
  the others takes the whole value it speaks of with it. Nothing changes for a schema made with `t`.
- A field called `example`, `examples`, `enum`, `const`, `default` or `x-…` gets its default like any other. It was refused as missing.
- **A request whose input has a codec, such as a date or a document, and a union is answered up to five times sooner.** TypeBox sorted the choices of every union in every call, and Nube now
  sorts those of each schema once. It also shortens `readSchema` and `checkSchema`.
- `/fhir` weighs 12% less JavaScript, and the guide of Colombia 8%. What each schema is called, checks and says of itself stays the same.
- The list of MCP tools says the type of a field called `constructor`, `toString` or `valueOf` that one member of a union has. It listed `null` beside it, which no host reads.

## 4.5.0 - 2027-01-02

- `bun run dev` starts a workspace's only app or lets you choose among several. Running `nube check --json`
  at the workspace root gives the commands to check each app.
- The dev server prints a command to open MCP Inspector when the app serves MCP. The starter guide walks
  through the same page of greetings over HTTP and MCP, and its tests show who can read a private greeting
  in two organizations.
- `nube crons` says which crons of the deployed Worker differ from those of its build, and `nube crons --push` leaves it with those of
  the build. `cf deploy` keeps the crons of a Worker whose last one was deleted, and each call then fails with `Handler does not export
  a scheduled() function`. Nothing changes until a project adds it to its deploy command. See
  [Remove the last cron](docs/guides/background-work.md#remove-the-last-cron).

### Observability

- `observability.redactQueryString` is `false` by default: Cloudflare's logs and traces keep each URL with its query string, so a call can be followed whole. That string can name a person or carry a token;
  state `redactQueryString: true` to remove it. A service that states it keeps what it says.
- Breaking: an unexpected error is logged by default, with `console.error(error)`: Cloudflare keeps its name, message and stack. Before, its message was withheld, so **a message that quotes a record now shows
  in the logs**. Nube withholds recognizable credentials and omits attached fields. Its spans receive only the exception class.
  `describeError` and the type `ErrorDescription` are removed: write `console.error(error)`, or `reportUnexpected(error, surface, requestId)` to name the request.
  The `nube.*` lines keep the request, and no longer `name`, `code`, `causes`, `issueCount` or `locations`.
- A call that answers an error of `errors.ts`, an `INVALID_INPUT` or an `UpstreamError` writes a `nube.operation.failed` line: its code, its status and the declared fields to correct. A 5xx also logs the
  error that was thrown. It is a line more for each failed call, which Workers Logs counts. See [The `nube.*` lines](docs/guides/observability.md#the-nube-lines).
- The message of an `UpstreamError` says how the service failed, `UPSTREAM_UNAVAILABLE: refused 401`, and that of a `SchemaValidationError` names the field, `/title must be string`.
- An `UpstreamError` keeps its `cause`, and its `reason` tells apart an answer too large, one that is no JSON and one of another shape, in `createFetch` and `portalSession`.
- The span of a query says the constraint it broke, and the class of an error that never reached Postgres, which was always `Error`.

### What every service says alike

The build refuses another version of what Nube already has, in the input, the output and the events of an operation and in `errors.ts`. Run `vp exec nube check` after you
upgrade: it says every place at once, and what to write in each.

- Breaking: a list of document types, sexes or regimes is Nube's, and so is each [shared schema](docs/guides/schemas-and-validation.md#one-schema-in-every-service): none is
  typed by hand, copied, or given another shape under the same name.

  | Before                                                            | Now                                                                                                         |
  | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
  | `documentType: t.Enum(['CC', 'TI', 'CE'])`                        | `...PayerDocument(['CC', 'TI', 'CE']).properties`, or `ColombianDocument` or `UsDocument` for every type    |
  | `sex: t.Enum(['M', 'F'])`                                         | `sex: Sex`, and `M` is read as `male`                                                                       |
  | `regime: t.Enum(['CONTRIBUTIVO', 'SUBSIDIADO'])`                  | `regime: HealthRegime`, and `CONTRIBUTIVO` is read as `contributory`                                        |
  | `t.Object({ … }, { $id: 'PatientSummary' })`, with its own fields | `payerMapping(PatientSummary, { details: { … } })`, or a name of its own: `{ $id: 'ClinicPatientSummary' }` |
  | The fields of `PostalAddress`, under another name or none         | `PostalAddress`                                                                                             |
  | `t.Object({ object: t.Literal('affiliation'), … })`               | `payerMapping(Affiliation, { … }).schema`                                                                   |

- Breaking: an error that Nube has is not declared again, with another meaning or the same, and no project has one of its own for another system that does not answer. See
  [Errors of integrations](docs/reference/standard-errors.md#errors-of-integrations).

  | Before, in `errors.ts`                                                                                                   | Now                                                                                                                                  |
  | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
  | `CREDENTIALS_REJECTED: 422`                                                                                              | Delete it. The route lists it, as before: `errors: ['CREDENTIALS_REJECTED']`                                                         |
  | `LOGIN_COOLING_DOWN: { status: 429, retryable: true, retryAfter: 900 }`, for another wait                                | Delete it, and give the seconds that are left: `throw errors.LOGIN_COOLING_DOWN({ retryAfter: 840 })`                                |
  | `PORTAL_UNAVAILABLE: 503`: a 502, 503 or 504 that ends in `UNAVAILABLE`, `UNREACHABLE`, `TIMEOUT`, `TIMED_OUT` or `DOWN` | `throw errors.UPSTREAM_UNAVAILABLE()` or `errors.UPSTREAM_TIMEOUT()`, which no route lists. `console.error` says which system it was |
  | `VERSION_CONFLICT: 409`                                                                                                  | Delete it. It is Nube's: 409, and not retryable                                                                                      |

- A failure says the seconds that are really left, and `Retry-After` with it, for each error that declares a `retryAfter`.
- `verifyIntegration`, of `@arbol-ai/nube/testing`, asks an integration with a payer the same fifteen cases as every other: a portal that is down, a word nobody knows, a password whose answer was lost, two
  organizations. See [The tests that every integration shares](docs/guides/provider-integrations.md#the-tests-that-every-integration-shares).
- `readDocument` writes the number of a document in the one way that services compare, and says whether it is of one person. `documentCases`, of `/testing`, has each case for a service that keeps its own copy. See
  [Identity documents](docs/guides/schemas-and-validation.md#identity-documents).
- `documentTypeCode` and `residenceZoneCode` give the code that the RDA and RIPS have for the same thing. See
  [The codes of the RDA and RIPS](docs/guides/schemas-and-validation.md#the-codes-of-the-rda-and-rips).
- `comparableText` writes a text with no accents, punctuation or double spaces, and in capitals, to compare it.
- `ColombianDocument`, `UsDocument` and `IdentityDocument` are also exports of `@arbol-ai/nube` and `/schemas`.

## 4.4.0 - 2027-01-01

### Guides are schemas

- Breaking: what a country asks for is a schema and a type of one name, as `Timestamp` is, and `.write` is gone. Name it in the contract, `output: AmbulatoryRDA`, and the handler answers the visit: see
  [Exchange records with other systems](docs/guides/interoperability.md).

  | Before                                                           | Now                                                |
  | ---------------------------------------------------------------- | -------------------------------------------------- |
  | `output: Bundle` and `AmbulatoryRDA.write({ … })`                | `output: AmbulatoryRDA` and `return visit`         |
  | `PatientRDA.write(patient).resource`                             | `output: PatientRDA` and `return patient`          |
  | `resources: [...]`, `composition`, `empty: { sectionAllergies }` | One field for each section: `allergies: []`        |
  | `missing`, and a `RECORD_INCOMPLETE` of your own in `errors.ts`  | 409 `RECORD_INCOMPLETE` by itself, with each field |
  | `missing`, to show it                                            | `guideIssues(AmbulatoryRDA, visit)`                |
  | `leftOut`                                                        | `guideOmissions(AmbulatoryRDA, visit)`             |
  | `ExtensionPatientNationality.write('170', 'Colombia')`           | `extensionPatientNationality('170', 'Colombia')`   |

- A visit is typed: TypeScript asks for each section, and takes in each the resources that go there. A resource is checked as FHIR has it too, so a `birthDate` of `ayer` no longer goes out.
- The resources of the RDA have the ids of the Ministry's manual, `CC-1020304050` or `Condition-0`, and link to each other by `#id`. Yours can be any, those of `defineId` too. An empty section goes out with the code and the text that the manual fixes, and nobody writes them.
- The RDA says which dates the Ministry refuses: a visit to come, of more than a year ago, that ends before it starts, or of today without its hour. It counts from the `timestamp` of the document, by default now.
- An extension of US Core or the RDA with several parts takes each by its name, and one with a code is a `valueCoding`. It was a text.
- `/fhir/colombia` has the short lists of codes of the RDA, such as `EntornoAtencion`: `.coding('05')` writes one with its address and its name, `.Code` is its schema and `.names` has the name of each.
- A document of the RDA says its `language`, when you give it.
- `FieldIssues` is also a type, and has a description of its own.
- `@arbol-ai/nube` exports the `Value` of TypeBox beside `t`, so a project needs no `typebox` of its own to write a guide outside a route.

### A list answers its rows

- The handler of a list receives `page`, spreads it in its query and answers the rows. Nube makes the page: `object`, `url`, `hasMore`, the `object` of each row, its dates as text, and the order of
  a page read backward. See [List](docs/guides/database.md#list).

  ```ts
  // Before
  const range = listRange(input);
  const rows = await db.query.notes.findMany({
    columns: { id: true, title: true },
    where: { organizationId, id: range.id },
    orderBy: { id: range.order },
    limit: range.limit,
  });
  return listPage(rows.map(presentNote), input);

  // Now
  return db.query.notes.findMany({
    ...page,
    columns: { id: true, title: true },
    where: { ...page.where, organizationId },
  });
  ```

- A list whose query leaves out a part of `page` fails at its first rows, and the log says what to write. TypeScript refuses a column that the output does not declare.
- `ListQuery(NoteId, {}, { order: 'asc' })` lists the oldest first.
- A list of what another API answers is its page: `{ data, hasMore }` or, when that API has a cursor of its own, `{ data, nextPage }` with `SearchResult(Claim)`. Nube writes the `object` of the page and of
  each item, and the `hasMore` of the second. See [A provider that pages itself](docs/guides/provider-integrations.md#a-provider-that-pages-itself).
- `listRange`, `listPage` and `sliceList` work as they did, and so does a handler that answers a whole page.
- Breaking: every `List` says its `url`, as a search does and as Stripe has it, never over MCP. Write `List(Note)` where you had `List(Note, { url: true })`. The type `ListOptions` is gone.

### One object, one name

- Breaking: the build refuses an object of four fields or more that two places say without a `$id`, and says where, every one at once. The OpenAPI document wrote it whole in each: name it once, and use it in both.

### Names that say what they do

- Breaking: Nube exports no name that ends in `Of`. What each one does and takes is the same, and the compiler stops at every old name:

  | Before                                    | Now                                            | From                |
  | ----------------------------------------- | ---------------------------------------------- | ------------------- |
  | `listOf(rows, query)`                     | `listPage(rows, query)`                        | `/schemas` and Nube |
  | `searchOf(rows, query)`                   | `searchPage(rows, query)`                      | `/schemas` and Nube |
  | `principalOf(claims)`                     | `readPrincipal(claims)`                        | Nube                |
  | `SchemaOf<typeof input>`                  | `ContractSchema<typeof input>`                 | Nube                |
  | `workos.sessionOf(id)`, `auth0.sessionOf` | `workos.createSession(id)`, `.createSession`   | `/testing`          |
  | `clientOf`, in the generated `client.ts`  | `createApiClient`, which `nube prepare` writes | `/client`           |

### A tool has the name of its operation

- `mcp: true` publishes a route as an MCP tool named after its operation: `getNote` is `get_note`. An object takes the same name when it has none, `mcp: { openWorld: false }`. A text still names
  it otherwise, so the tools that you have keep their names. `nube gen route` takes `--mcp`. See [Serve operations to agents](docs/guides/mcp.md).
- The build, which refuses two tools of one name, now says both operations.

### A folder for each resource

- `nube gen route` writes a resource in a folder: its schemas in `lib/notes/schemas.ts`, a function for the operation in `lib/notes/notes.ts` and a route whose handler calls it. A later route adds
  its own at the end of both, and changes nothing that is there. A resource that is one file, `lib/notes.ts`, stays one until you divide it.
- The type `Context` is what a function of `lib/` takes from its route: the caller, the bindings, what `context.ts` prepares and the errors it may throw, `Context<'NOTE_NOT_FOUND'>`. A route that calls
  it and does not declare that error does not compile.
- New projects come with `lib/greetings/` divided so, and so is `examples/clinic`. See [Divide by resource](.agents/skills/nube/references/project.md#divide-by-resource).
- Fixed, a new project starts on the `compatibilityDate` that the Cloudflare packages it pins know. It took the date of the day, and from 2027-01-01 those packages refused it: `vp dev` and `vp preview` did not start.
  In a project that fails so, write `compatibilityDate: '2026-12-21'` in `nube.config.ts`.
- The `tsconfig.json` of a new project adds `ESNext.Date`, which has the `toTemporalInstant()` that the guides use. In a project that you have, add it to `lib`.

## 4.3.0 - 2026-12-31

It can refuse a name, though it is a minor: only lint does, never a build or a service that runs. A project that upgrades keeps the lint and the format it has: for the new ones, follow
[Move from the presets](docs/guides/lint-and-format.md#move-from-the-presets).

### New projects

- `bun fmt`, `bun lint` and `bun test`, of Bun 1.5, format, lint and test a new project, and `bunfig.toml` is their whole configuration: five of Bun's rule categories, a few rules by name and the rules
  of Nube, which Bun loads from `@arbol-ai/nube/lint-plugin`. No other file or lint package is needed. See [Lint and format](docs/guides/lint-and-format.md).
- Every rule is an error, and what newer JavaScript replaced is refused: see [Nothing that a newer version replaced](docs/guides/lint-and-format.md#nothing-that-a-newer-version-replaced). Lint reads the
  types, so it also refuses a promise that nobody waits for, a `switch` that misses a case and `as unknown as`.
- The format sorts imports, `package.json` and Tailwind classes, formats JSDoc and its examples, and puts trailing commas everywhere. The starter installs Tailwind CSS, which Bun needs to order the
  classes in JSX and `cn()`.
- `tsconfig.json` adds `exactOptionalPropertyTypes`, `noImplicitReturns` and `erasableSyntaxOnly`.
- `bun run verify` checks the greeting contract and scope alongside the types and Worker build.
- Generated apps run `cf dev` and `cf build` with the Worker and bindings from `nube.config.ts`.
  Existing apps can add the same [Cloudflare configuration](docs/reference/configuration.md) to use the CLI.
- New projects start on Vite+ 1.12.0, which closes [GHSA-wjh6-3hx9-jchm](https://github.com/advisories/GHSA-wjh6-3hx9-jchm): a project's registry settings could run
  code on the machine of who develops it. An existing project raises `vite-plus` to 1.12.0 and every `@voidzero-dev/vite-plus-core` it pins to 8.4.5000, which go together.

### Lint

- Deprecated: `@arbol-ai/nube/oxlint` and `@arbol-ai/nube/oxfmt`, with the optional peers `oxlint`, `oxfmt` and `ultracite`. They work as they did and print a warning, and 5.0.0
  removes them. See [Move from the presets](docs/guides/lint-and-format.md#move-from-the-presets).
- Breaking, for lint alone: `nube/no-generic-name` refuses `fetchData`, `fetchItems` and any other name made only of `fetch` and words that fit
  anything, as the skill already asked. Name what it answers, such as `listNotes`. `fetch` alone is still accepted, for what stands in for the
  platform's own. The skill now lists the same verbs as the rule, with `get`, `set`, `check` and `perform`.
- The plugin has three rules more. `nube/no-legacy-syntax` refuses `.prototype`, `new Promise`, `for in`, `enum`, `export =`, `private`, `public` and `function` outside a
  generator. `nube/no-legacy-api` refuses `Date`, `Buffer`, `btoa` and `atob`, and `nube/no-unknown-cast` refuses `as unknown as`. A project turns them on in its `bunfig.toml`.

### Contract

- A `Timestamp` or a `Moment` that leaves the years 0000 to 9999 once in UTC is refused with a 400. In Bogotá, `9999-12-31T23:59:59-05:00` was admitted, and the answer that carried it was a 500. For «no
  end», leave the field out or write the instant in UTC, `9999-12-31T23:59:59Z`.
- `readSchema` and `checkSchema` refuse a list where a map whose keys have a pattern belongs, and name the field. They threw a `TypeError`, so the answer of a service in PHP, which writes an empty map as
  `[]`, was a 500 and not `UPSTREAM_UNAVAILABLE`.

### Web apps

- A page that reads `Scope` of `auth.ts` leaves out the identity provider's code whatever its constants are called. A `const workos = workosAuth(…)` stayed in the page, with what verifies tokens, because
  the path `@arbol-ai/nube/workos` has the same word: 23 kB compressed in the first load of the project where it was found.

### FHIR

- FHIR R4 checks reject impossible calendar dates and misspelled primitive companions in extensions.
  `readResource` keeps a source's reason for an absent required primitive, including a withheld value,
  and preserves the positions in companion arrays such as `_given`.

## 4.2.0 - 2026-12-27

It can refuse a build, though it is a minor: 4.0.0 came out the same day, and only the build of a Preview is refused, never one of production. What each service of an
authorization has of its own is published only by a project that gives its table.

### Previews

- Breaking, for the build of a Preview alone: a project that declares no `environments.preview` is refused. It was built with the bindings, the secrets and the issuer of production, and a warning. To
  keep that, name production's bindings there on purpose: see [Choose its data](docs/guides/staging.md#choose-its-data).
- Breaking, for the build of a Preview alone: a KV or a D1 with no `id`, or an R2 with no `name`, is refused in `preview`. Cloudflare's `cf previews deploy` left it out without a word, and the Preview
  failed where it used it. The guide said that one was created, which only `cf deploy` does. See [Bindings per environment](docs/guides/bindings.md#bindings-per-environment).

### Payers

- `payerMapping(Authorization, { services: service })` takes the table of its services, and the contract says what the `details` of each are. They were answered and not published, and a table given there
  published one object where the answer has a list. See [What it answers](docs/guides/payers.md#what-it-answers).

### Documentation

- What a rule of `t.Refine` reads: [the value as JSON has it](docs/guides/schemas-and-validation.md#defaults-codecs-and-rules-of-your-own), where a `Day` is text.

## 4.1.0 - 2026-12-27

It asks an app for changes, though it is a minor: 4.0.0 came out the same day. An app on `^4.0.0` makes the ones marked as breaking.

### Web client

- Breaking, **a write asks again for what it changes only when the app says so once**. In `app/main.tsx`, where the cache is made, write
  `new QueryClient({ mutationCache: new MutationCache({ onSettled: refreshAfterWrite }) })`, with `refreshAfterWrite` of `@arbol-ai/nube/client`. Without it a page shows what
  was there before the write. `createClient` no longer takes `queryClient`, so the compiler stops at that place. In exchange a page adds its own `onSuccess` to
  `mutationOptions()` without losing the refresh, which now follows a failure too. See [Refresh after a write](docs/guides/web-apps.md#refresh-after-a-write).
- Breaking, `infiniteQueryOptions` gives the items of the pages in one list. In place of `query.data.pages.flatMap((page) => page.data)` write `query.data`. The cache still keeps
  the pages, for a `select` of your own. It takes `skipToken`, as `queryOptions` does.
- Breaking for types alone, the answer of a route with `expand` follows what a page asks: `expand: ['author']` gives the author, and without it `note.author` is the id. A helper
  that told one from the other can go. See [Related objects](docs/guides/web-apps.md#related-objects).
- `expand` takes a `false` and leaves it out: `expand: [can(me.permissions, api.authors.list) && 'author']`. There the relation is either of the two.
- `allQueryOptions` reads a short list whole, such as the options of a filter: `useQuery(api.folders.list.allQueryOptions({}))`. One of more than 20 pages fails, and never
  answers a part. See [Lists](docs/guides/web-apps.md#lists).
- The starter sets `defaultPreloadStaleTime: 0` in its router, so the query cache alone says what is old. Add it to yours, in `app/main.tsx`. It starts on
  TanStack Router 1.172, which keeps a layout still while the page inside it loads, and its `AGENTS.md` names the pages for agents that TanStack Router ships.
- The starter and the guides read with `queryClient.query` and `queryClient.infiniteQuery`, in place of `ensureQueryData` and the others that TanStack Query deprecated.

## 4.0.0 - 2026-12-27

### Ranges

- `createdAt: t.Optional(Bounds(Moment))` reads `?createdAt[gte]=2026-01-01&createdAt[lt]=2026-02-01`, and gives the handler `{ gte, lt }`. It takes days, instants and numbers.
  `Moment` is a day or an instant, `instantBounds(bounds, timeZone)` turns days into the instants they cover, and `isInBounds` asks a value in memory. See
  [Ranges](docs/guides/schemas-and-validation.md#ranges).
- A list in a query also reads `tags[]=a&tags[]=b`, where a value may have a comma. `tags=a,b` reads as before.
- Breaking, `dateRange`, `isInDateRange` and the type `DateRange` are gone, and with them the `from` and `to` of a list. In place of `...dateRange(Day)` write the field it filters,
  `visitedOn: t.Optional(Bounds(Day))`, and in place of `isInDateRange(day, input)` write `isInBounds(day, input.visitedOn)`. A caller sends `visitedOn[gte]` for `from`, and for `to`
  `visitedOn[lte]` with days or `visitedOn[lt]` with instants, since `to` included its day and left out its instant.

### Searches

- `SearchQuery({ status: NoteStatus, createdAt: Moment, text: SearchText })` reads `query=status:'open' AND createdAt>='2026-01-31'` into conditions typed by their field, so
  a handler never sees the text. `SearchResult(Note)` answers `nextPage`, and `totalCount` when asked. `searchRange` and `searchOf` read and make a page. See
  [Search](docs/guides/database.md#search-with-searchrange-and-searchpage).
- The web client pages a search with `infiniteQueryOptions`, and a build refuses an MCP tool that answers one without `limit` and `page`. A list that says its `nextPage`, such as
  a feed of changes, is asked for with `page` too.

### Related objects

- `expand: Expand({ author: Scope.USERS_READ })` lets a caller ask for the whole of a related object, `expand[]=author`, and `Expandable(UserId, User)` is the field that answers
  its id or the object. A caller without the scope is refused before the handler runs, and its `WWW-Authenticate` names it. See
  [Related objects](docs/guides/schemas-and-validation.md#related-objects).

### Contract

- `resourceNames: true` in `nube.config.ts` names operations by resource: `notes.versions.get` in OpenAPI and `api.notes.versions.get()` in the web client. See
  [Name operations by resource](docs/guides/api-first.md#name-operations-by-resource).
- `List(Note, { url: true })` also answers the path it was read at.
- Breaking, a `DELETE` reads its fields from its path and its query string, `DELETE /v1/notes/note_1?expectedVersion=3`, and has no body. One sent to it is refused and never ignored,
  except the `{}` of an earlier web client. An input with a field that no query string carries stops the build.
- The OpenAPI document says how a long call's task is read by its route, `GET /v1/operation-tasks/{taskId}`, in place of its `operationId`.

## 3.3.0 - 2026-12-27

### Queries in the traces

- Each query to Postgres has a span, `SELECT notes authors`, with its time, how many rows came or the code Postgres refused it with. A project with `pg` in its `dependencies`
  has them with nothing to write. A span never holds the query's text or its values. See [Queries](docs/guides/observability.md#queries).
- `tracing.enterSpan` runs its work in a project's tests, where it was missing, so code with a span of its own can be tested.

### Documents of payers

- `PayerDocument(['CC', 'TI', 'NU'])` is the input of a lookup: the types that one portal can look for, each described, with its number checked. See
  [The documents a portal takes](docs/guides/payers.md#the-documents-a-portal-takes).
- `DocumentType` has `NU`, `PD`, `TE` and `RM`, which payers of Colombia have and its Ministry of Health does not list. `payerMapping` answered them as `custom`, with
  `payerDocumentType`. `ColombianDocument` takes none, so none reaches FHIR.

### Contract

- Each error in the OpenAPI document has an example of its answer, for a documentation site to show. One with a `dataSchema` of its own has none.

### Builds

- A build on a Node.js without `Temporal` stops and names it: `Nube needs Node.js 26.12 or later, and this is v24.22.1`. It stopped before over a `compatibilityDate` that was right.
- `nube init` and `create-nube` write `.node-version`, which Cloudflare's Workers Builds reads, and the project's GitHub workflow runs the Node.js of its `package.json`. Both ran Node.js 24, where the
  project does not build.
- The delivery guide says how to release a container whose image Cloudflare's registry takes too long to store.

## 3.2.0 - 2026-12-26

### Sign in to an MCP server

- `mcp: { authorizationServer: 'https://mcp.example.com' }`, in `nube.config.ts`, sends an MCP client to sign a person in at a server in front of `tokens.issuer`. The issuer
  still signs the tokens. See [Sign in through a server of your own](docs/guides/mcp.md#sign-in-through-a-server-of-your-own).
- The metadata of `/mcp` lists the scopes of its tools alone, so a client no longer asks a person for the permission of a route that no tool uses. That of the HTTP API is as it was.

### Errors

An error is its code. It has no message, in English or in any other language.

- `defineErrors({ NOTE_NOT_FOUND: 404 })` takes the status alone, or `{ status, retryable, retryAfter, dataSchema }`.
- Nube has the errors that integrations with a portal share, such as `CONNECTION_NOT_FOUND` and `CREDENTIALS_REJECTED`: a route lists them, and
  `errors.ts` does not declare them. See [Errors of integrations](docs/reference/standard-errors.md#errors-of-integrations).

Breaking:

- `message` is refused in `errors.ts`. Take it out, and word the code in the screen that shows it.
- An HTTP problem has no `title` and no `detail`, and an answer has no `Content-Language`. `errors` still says which field is wrong and what it takes.
- `#nube/errors` and `ErrorLanguages` are gone. A `Failure` has no `message`, `ClientError` no `detail` nor `problem.title`, and its `message` is the code.
- A web client that an earlier version generated takes a problem without `title` for `INTERNAL_ERROR`. A service publishes its page and its API together, so only a page
  that was open during the release meets it, until it is reloaded.

### One `auth.ts`

`auth.ts` says who enters and what a scope opens. `Scope` and `roles` are its named exports, as before, and what `verifier.ts` exported by default is now its default export:

```ts
export const Scope = defineScopes('notebook', { notes: ['read'] });

export default defineAuth(workosAuth((env) => ({ apiKey: env.WORKOS_API_KEY })));
```

A page that imports `Scope` from `#auth` gets the scopes alone: the browser never downloads who enters, nor the identity provider's code.

Breaking: `verifier.ts` is not read, and the build refuses it instead of admitting nobody. Move its default export to `auth.ts`, delete it and take it out of `tsconfig.json`.

### Examples

[`examples/`](examples/README.md) is two services of a clinic: `payer`, an integration that stores nothing, and `clinic`, a health record in FHIR with each piece of Cloudflare once.
Every guide speaks of patients, laboratories and payers. Each branch gets a Preview of both, which an agent enters with an API key.

### Ids

- `defineResourceId('Patient')`, of `/fhir`, makes the ids of your own FHIR resources: `patient-01jfw8…`, since FHIR takes no `_` in an `id`.
- `ConversationId` and `MessageId` are the ids of the shared `Conversation` and `Message`.
- `nube gen route` writes `projectId: ProjectId.schema` when a module of `lib/` has that id.

Breaking, for a service that answers `Conversation` or `Message`: their ids are those two kinds, and a field with nothing to say is left out where it was `null`. `authorKind` is `person`, `agent` or
`service`. A database that keeps UUIDs keeps them: answer `MessageId.fromUuid(row.id)`.

### Payers

- `payerMapping` reads the name, the city and the state that a portal writes all in capitals: `ANA DE LA CRUZ` is `Ana de la Cruz`. `readName` does it for a name in `details`. See
  [Names](docs/guides/payers.md#names).
- `RADICADA` is `filed`, and no longer `requested`. `NO APROBADA` is `custom`, and no longer `denied`: it may be one that nobody has looked at yet.
- A type of document or a sex that nobody has mapped is `custom`, with the payer's word in `payerDocumentType` or `payerSex`, as every other code. It was in `customFields`. `NACIDO VIVO`, `NIT` and
  the other names of a document have their code.
- `Affiliation` and `Authorization` say the `timeZone` of the payer. Breaking: a service that answers them gives it.
- [`examples/payer`](examples/payer) is a complete integration.

### Identity documents

- `ColombianDocument` checks the number by its type: a `CC` has 3 to 10 digits. Breaking: letters are capitals, and a number that a `CC`, `TI`, `RC`, `RUT` or `SI` cannot have is refused. See
  [each type and its number](docs/guides/fhir.md#people), and [a person with no document](docs/guides/fhir.md#a-person-with-no-document).
- `UsDocument` takes a Medicaid number, `MA`, and a permanent resident card, `PRC`. Its error says what the type has.
- `ListQuery(VisitId, ColombianDocument)` takes an object with a rule of its own, and keeps it.

### Previews

- A Preview that states a binding to one of the Worker's own Durable Objects or entrypoints uses production's, as with any other store it states. It reached the Preview's own before.
  See [Use production's object](docs/guides/staging.md#use-productions-object).
- A Preview that shares a binding of production says so: `environments.preview.env` names the same binding. The error that asks for it says how.
- [Try a branch with production's data](docs/guides/staging.md): enter by an API key or as a machine, which need no address registered with whoever signs people in.

### Usage

Each batch of usage is a span, `queue usage` and `send usage`, which says how much of each feature it carried and whether it went. `vp dev` prints it: `send usage lookups 3  ok  12 ms`.
See [Check that usage was sent](docs/guides/metering.md#check-that-usage-was-sent).

### Integrations

- `matchesSecret`, of `/api-key`, compares a key with the one a service holds, in constant time.
- `createFetch({ fetcher: env.PAYER })` calls another Worker's HTTP API through its Service Binding, and `vp dev` lets it in.
- `payerMapping` with fields of a payer's own answers one object, which an operation takes as its `output`.
- `readDocuments(patient.identifier, 'CO')` reads the documents of one country, and `personName` takes any number of surnames.

### FHIR

The types are those of `@types/fhir`, the most used ones, and the schemas are the same. [Take only what you use](docs/guides/fhir.md#take-only-what-you-use) says what each import weighs.
Breaking, for code that names them: `BaseElement`, `BackboneElement`, `BaseResource` and `DomainResource` are gone from `/fhir`. Import `Element`, `BackboneElement`, `Resource` and `DomainResource` from `fhir/r4`.

## 3.1.0 - 2026-12-26

### Health data

`@arbol-ai/nube/fhir` is [HL7 FHIR R4](docs/guides/fhir.md): every resource and datatype, each a schema and a type of one name.

- **Units**: `quantity(95, 'mg/dL')` takes the code of UCUM; `quantity(2, 'tablets')` is a unit of your own. `readUnit` reads one as a source writes it.
- **Results**: `readObservedValue('<0.5', { unit: 'mg/dL' })` puts a number, a range, a ratio, a boolean or a text in its field of the `Observation`.
- **Codes**: `Icd10`, `Icd10Cm`, `Icd11`, `Cups`, `Cum`, `Cpt`, `Loinc`, `SnomedCt` and the others have the same members, `Code`, `Coding`, `coding` and `read`. `defineCodeSystem` makes one of your own.
- **Diagnoses**: `Diagnosis` is a code of CIE-10, CIE-11 or one of each.
- **People**: `documentIdentifier`, `readDocuments`, `payerReference` and `providerReference` serve [Colombia and the United States](docs/guides/fhir.md#people) alike.
- **Any source**: `readResource` puts each fact in its field, and what FHIR has no field for in an extension.
- **Any country**: [`write`](docs/guides/interoperability.md) says one record as each asks for it: `AmbulatoryRDA.write(visit)`, `UsCorePatient.write(patient)`, `SummaryIPS.write(visit)`.

[What a payer says of a person](docs/guides/payers.md) has one shape for every payer, `Affiliation` and `Authorization`, and `payerMapping` is the table of each.

### Dates

`Timestamp` and `Day` are text in JSON and [`Temporal`](docs/guides/schemas-and-validation.md#dates) in code. `Static<typeof Note>` is a note in code, and `StaticEncode<typeof Note>` in JSON. `dateRange(Day)` gives a list its `from` and `to`, and `readDay`,
`readTimestamp` and, of `/phone`, `readPhone` read what another system writes.

Breaking: a handler receives and answers `Temporal` where it had text, for `Timestamp`, a `SignedUrl` and a `Task`. For a column that Drizzle reads as a `Date`,
write `row.createdAt.toTemporalInstant()`. Node.js 26.12 is the least, the first with `Temporal`. A Worker with a compatibility date before `2026-12-01` gets the flag from Nube.

### Errors

Breaking: an error's `dataSchema` is what its caller gets, over HTTP and in a tool alike, and `publicData` is gone. Delete `publicData: true`. An error that declared data without it
now sends that data over HTTP: leave out what the caller must not see. A field marked `secret: true` stops the build.

### OpenAPI

- A shared schema is the same component in every service, so a document that joins several can keep one `Patient`. A `$ref` says only what its component does not.
- A value out of a few is one `enum` with its type, and a choice of named objects is `oneOf` with its `discriminator`. See [Choices](docs/guides/schemas-and-validation.md#choices).
- Breaking, for a tool that lists a schema longer than 32,768 characters: each named definition is under `$defs`, once.

### Policies

Breaking, for a project that decides access to one resource: `access.ts` is `policy.ts` and `defineAccess` is `definePolicy`. `defineAuth` says who gets in, and `definePolicy`
who may do what with each resource. A route still states `access`, and a handler asks `access.check`.

| Before                                         | Now                                           |
| ---------------------------------------------- | --------------------------------------------- |
| `defineAccess`, `workosAccess`, `auth0Access`  | `definePolicy`, `workosPolicy`, `auth0Policy` |
| `AccessConfig`, `AccessProvider`               | `PolicyConfig`, `PolicyProvider`              |
| `WorkosAccessSettings`, `Auth0AccessSettings`  | `WorkosPolicySettings`, `Auth0PolicySettings` |
| `access`, of an application made with `nube()` | `policy`                                      |

### Entries

Breaking, each thing is in one place:

| Before                                                                     | Now                                             |
| -------------------------------------------------------------------------- | ----------------------------------------------- |
| `STANDARD_ERRORS` and `StandardCode`, of `/standard-errors`                | `/errors`                                       |
| `verifyAccessToken`, `principalOf` and `AccessTokenPolicy`, of `/auth-jwt` | The package root, which has them too            |
| `routeDeclarations` and `MiddlewareData`, of the package root              | `/bind`, for generated code: run `nube prepare` |
| `/http-paths` and `/names`                                                 | Removed                                         |

Breaking, a verb means [one thing in every entry](docs/reference/exports.md#names):

| Before                              | Now                    |
| ----------------------------------- | ---------------------- |
| `retryAfterSeconds`, of `/fetch`    | `readRetryAfter`       |
| `taskSubscription`, of `/mcp/tasks` | `readTaskSubscription` |
| `attachTasks`, of `/mcp/tasks`      | `serveTasks`           |

### Faster and smaller

- A list of 50 FHIR patients is answered in a third of the time, and one of 50 notes in three fifths.
- A page that uses `Uuid` alone had 40 kB of Nube, and has 2. A Worker carries only the schemas it uses.
- `vp build` names the packages of 100 kB or more that a Worker loads each time it starts.
- With WorkOS, the first token a Worker sees waits for one request instead of two.

### Also

- `Conversation` and `Message` are [a chat, a thread or a call](docs/guides/schemas-and-validation.md#conversations-and-messages) in one shape.
- [One name for each thing](.agents/skills/nube/references/conventions.md#one-name-for-each-thing) says how each fact is written, and
  [Choose a new name](.agents/skills/nube/references/conventions.md#choose-a-new-name) how to add one.
- `AGENTS.md` and `SECURITY.md` say that a person reviews the work and answers for it, and that no AI tool is an author.

## 3.0.0 - 2026-12-26

Breaking, `workosAuth`, `clerkAuth` and `apiKey` keep an admitted caller for thirty seconds, where they asked the provider on every
request. A person who loses a role, or a revoked key, may go on for that long. `cacheTtlMs: 0` asks every time, as before, and up to
300,000 milliseconds is taken. Calls that bring the same credential at once now share one question: a page that opens with eight of
them asked WorkOS twenty-four things, and asks three. A refusal is never kept, and the token is still checked every time. See
[WorkOS](docs/guides/workos.md).

`workosAuth` asks WorkOS in one round less about a person whose credential does not name their membership, such as an API key, from
their second time on: it reads the roles of the membership they last had beside the rest, and reads them again when it is another by
now. WorkOS has five seconds for each question, not for all of them together, so one that is slow but answers no longer refuses a
person's key.

The rate limit of `rateLimit` counts a caller the isolate admitted before ahead of asking its provider, so one over the limit no longer
spends the calls everyone's sign-ins share. Each call of such a caller counts, also one that is then refused.

Skills can live in an R2 bucket and change without a deployment: `mcp: { skillsBucket: 'SKILLS' }` in `nube.config.ts` serves each folder
`<name>/SKILL.md`, with the files it names, beside those of `mcp/skills/`. `mcp.skillTool` also serves the skills through one tool, which no
project could turn on. See [Change skills without a deployment](docs/guides/mcp.md#change-skills-without-a-deployment).

A field that takes one of a few values says which when it refuses another: `must be one of "cash", "card"`, for `must be equal to one of
the allowed values`. A test that reads the old text changes.

A new web app opens the connection its API calls use while its scripts load, with `<link vite-ignore rel="preconnect" href="/" crossorigin />` in
`index.html`. Add the line to an app you have. `resolveScopeGroups` is exported, for the permissions of a token you read yourself:
`matchesScopes([scope], resolveScopeGroups(granted, ['integrations:notebook']))`.

Breaking, for a call that asks `access` something and never awaits the answer: it answers `INTERNAL_ERROR`, and the log names the
verb, the action and the type, with the stack of the line. A promise is always true, so `if (!access.check(…))` refuses nobody, and an
`access.grant` that nobody awaits fails unseen. The new lint rule `nube/await-access` says so before the code runs. Awaited later, in a
`Promise.all`, returned or handed to `waitUntil`, an answer is as good as before. See
[Ask inside a handler](docs/guides/access.md#ask-inside-a-handler).

Breaking, for a list of clients that is stated without a value, such as `clients: env.CLIENT_IDS` where the environment has none, or with
an empty id: `authJwt` and `workosAuth`, in `connect.clients`, refuse it and say what it takes. Leave the setting out where
that is what you want.

Breaking, for the type check alone: the browser client's upload, a route with `http.body: 'bytes'`, no longer has `mutationOptions`. It
sent no file, so every call it made was refused. Call the method inside a `mutationFn`, as
[Take a file](docs/guides/files.md#take-a-file) shows.

Breaking, for the build alone: it refuses a `GET` or a byte body with a field no query string carries, such as an object or a list
of objects, and says which one and what to write. The route was published and refused every call that sent it. It also refuses a byte body
whose input is a union, whose fields the OpenAPI document left out.

Breaking, a write refuses a field of its input sent in the query string with `INVALID_INPUT`, and says where it goes. It was ignored,
so a caller that sent an optional field there read a success. Any other key still passes.

Breaking, every object of a contract admits the fields it declares and no other, at any depth, as its root did. A column nobody
declared inside `note`, or in the rows of a list, reached the caller with a 200; now the type check names it, `note.ownerEmail`,
and the call answers `INTERNAL_ERROR`. The type check does not see what a JSON column holds: before an upgrade, read each one you
answer with `readSchema`, which drops what its schema does not name. An object made with `t.Partial`, `t.Pick` or `t.Omit` from a
closed one was open too. A caller's undeclared field there answers `INVALID_INPUT`. No contract writes
`additionalProperties: false` any more; one that admits other fields says `additionalProperties: true`. An intersection closes as a
whole, so the OpenAPI document writes a named schema in place where it is a part of one. See
[What an object admits](docs/guides/schemas-and-validation.md#what-an-object-admits).

Breaking, for the build alone: what is no schema in a contract stops it, and the editor marks it: fields nested without
`t.Object`, `'string'`, `String`, an undefined name, another library's schema. Such a field admitted any value or failed every
call, and the OpenAPI document did not say what it holds. See
[What is a schema](docs/guides/schemas-and-validation.md#what-is-a-schema).

Breaking, for the build alone: it says what to write in every field of a contract, an error, a middleware, `context.ts` or
`nube.config.ts` that holds something it does not take, after the file and the operation: `routes/v1/notes/index.get.ts:
Operation "listNotes": openapi takes true, to publish the route, or false.` It refuses what it let pass: a blank title, a tool
without a description or an `effect`, `http: { sucessStatus: 201 }`, `retriable` in `defineErrors`, a `defineMiddleware` without
its handler.

Breaking, `workosAccess` reads its settings from the environment, as `workosAuth` does: write
`workosAccess((env) => ({ apiKey: env.WORKOS_API_KEY }))` for `workosAccess({ apiKey: (env) => env.WORKOS_API_KEY })`. One it does not
take is refused by name, by the compiler and by a call. `WorkosAccessOptions` is `WorkosAccessSettings`.

Breaking, `/access/authzen` is gone, with `authzenAccess` and `AuthzenOptions`. Another policy service is
[an object of your own](docs/guides/access.md#decide-with-your-own-code) in `access.ts`, with `evaluate` and whatever else your handlers
ask for.

Breaking, `createTestWorkos` has no `verify`. Take `verify: workos.verify` out of `createTestHandler`, and your own `verifier.ts` admits
the callers: state the `issuer` and the `origin` of `nube.config.ts` and hand the calls `{ ...workos.env, DB }`, under the names your
`verifier.ts` reads. A key or a secret of your own in its place, such as `'sk_test'`, is answered `401`, as WorkOS does. A
session is then one for an operation with `credentials: ['session']`, which claims alone do not say. `workos.asked` also holds what
`workosAuth` asked about the caller, so compare what comes after it, or look for the one question with `toContain`.

Breaking, `/workos` no longer exports `credentialOf` and `WorkosCredential`. Where a handler compared `credentialOf(claims)`, state
`credentials: ['session']` in its contract, or read `authority.credential`. The type is `Credential`, of the root.

Breaking, the settings of `workosAuth` are exact: one it does not take, such as `scopeGroup`, is a type error where it is written,
inside `sessions` and `connect` too, and a call refuses it by name. The compiler reads them in `workosAuth((env) => …)`, without a
type argument.

Breaking, for the type check alone: the `operation` a rule reads, in `verifier.ts`, `context.ts`, a middleware, `meter.ts` and
`dimensions`, is the name of one of the project's operations, `OperationName`, and no longer any text. A comparison with a name that
none has, `operation === 'createNte'`, was never true, and nothing said so; now it stops the type check. Write one the editor
completes, which `nube prepare` lists in `.nube/names.d.ts`; at a former address of a route, that is the operation's own. Code that
several services share reads it as text: `const name: string | undefined = operation`.

Breaking, for the build alone: a schema with a rule that nothing keeps stops it, and it names the field. `maxLenght: 80`, a
`maximum` on a text, `format: 'datetime'` and `secret: 'yes'` did nothing, and nobody said so; a pattern that is no regular expression,
of a text or of the keys of a map, failed every call, and a default the schema itself refuses failed each one that left the field out. Write what the refusal
says. The same stops what no value could meet: a type JSON does not have, such as that of `t.BigInt()`, `t.Undefined()` or
`{ type: 'strin' }`, an empty `t.Enum([])`, a `minimum` over its `maximum`, a negative `minLength` and a required field that is not
declared. It takes every keyword of JSON Schema 2020-12 and of OpenAPI 3.1, and the formats you register with TypeBox. A keyword of
your own keeps its place with `x-` before its name: `order: 1` is `'x-order': 1`, where the code that reads it says so too. See
[What is a schema](docs/guides/schemas-and-validation.md#what-is-a-schema).

Breaking, for the build alone: it refuses a `compatibilityDate` that is no date, such as `'25-12-2026'`, which reached Cloudflare as it
was. Write the year, the month and the day: `'2026-12-25'`.

Breaking, for the type check alone: `events?.send(event)` takes what the contract's `events` declares, and no longer anything. An
event with another field or value was refused only at run time, where it failed the call; now it stops the type check, which names
the field. A handler whose contract declares no `events` has none to send, for they reached nobody: declare them in the contract,
`events: { step: t.String() }`. A helper that sends them says which with the type `EventSink`:
`(events: EventSink<{ step: string }> | undefined) => events?.send({ step: 'read' })`. See
[Send events while it works](docs/reference/operations.md#send-events-while-it-works).

Breaking: the `status` of an error is one of 4xx or 5xx that HTTP registers, in the type and in the build. `status: 200` compiled, and
`status: 499` passed the build too: write the registered one that says what happened, such as 409 or 422. A definition kept apart,
`const gone = { status: 404, … }`, stops the type check, since the compiler reads any number there: write `as const` after it, or the
error in place.

Breaking, for the type check alone: an error with the name of a standard one, such as `FORBIDDEN`, is refused in the editor. The build
refused it already. Give it a name of its own, such as `NOTE_FORBIDDEN`, or throw the standard one, which every handler has:
`throw errors.FORBIDDEN()`.

Breaking, `/client` no longer exports `clientFor`, `ClientInput`, `ClientManifest`, `OperationName`, `ReadOperationName`,
`OperationInput` and `OperationOutput`, which the generated client used. Write `Input<'createNote'>` and `Output<'listNotes'>`, of
`#nube/client`.

Breaking, for the build alone: it refuses a rule of `public/_headers` that keeps every file under `/assets/`, such as `/assets/*` or
`/*` with a `max-age`, `immutable` or `stale-while-revalidate`. Delete that `Cache-Control`: the build writes a rule for each file
named by its hash, which a browser keeps for a year. See [Response headers](docs/guides/web-apps.md#response-headers).

Added, roles. `defineRoles` in `auth.ts` names the ones a product starts with, `editor: ['viewer', Scope.NOTES_WRITE]`, and
`nube roles` says what each may call, what no role may and which scopes nothing asks for. `nube roles --workos` compares them with a
WorkOS environment, and `--push` creates the permissions and the roles it lacks. In a page, `can(me.permissions, api.notes.update)` of
`/client` says whether to show a button. See [Give people roles](docs/guides/scopes.md#give-people-roles).

Added, a Preview of each branch with one command. A new project declares `environments: { preview: {} }` and has the script
`deploy:preview`, for the Preview command of Workers Builds. `vp build --mode preview` needs no `CLOUDFLARE_PREVIEW_BUILD=true` beside it
any more, and what it builds is a Preview, which `cf deploy` refuses: before, that flag alone built the settings of a Preview for
production's Worker. Where a build has the variable, `vp build`, `nube check` and `nube prepare` take the `preview` environment that the
project declares without `--mode`, and a Preview built with production's bindings says so. See
[Previews](.agents/skills/nube/references/delivery.md#previews).

Added, `checkScopes` in `defineAuth`: it refuses, by throwing, the scopes that whoever grants them could not tell apart, in `nube check`
and in the build. `clerkAuth` refuses with it two that are one Clerk permission, such as `notebook:notes:read` and `directory:notes:read`.

Added, `auth0Auth` of `/auth0`: who signs callers in is Auth0, in one line of `verifier.ts`. It admits people at your own applications
with what their roles grant, applications that people allowed, such as an MCP client, with no more than they allowed, and machines.
Replace with it the `verifier.ts` that the guide showed for Auth0, if you copied that one. A machine's `principal.actorId` is then its
client id, without `@clients`, and a token without an organization is refused unless the settings state the one `organizationId` of the
service. See [Auth0](docs/guides/auth0.md#admit-callers).

Added, `auth0Access` of `/auth0`: Auth0 FGA decides access to one resource, or an OpenFGA server of your own. It answers every verb of a
handler's `access`. The authorization model declares `organization` in each type, and a resource of another organization is denied
whatever the model says. See [Decide with Auth0 FGA](docs/guides/access.md#decide-with-auth0-fga).

Added, `createTestAuth0` of `/testing`: a stand-in for your Auth0 tenant and your Auth0 FGA store, with a person at your web app, an
application they allowed and a machine. Your own `verifier.ts` and `access.ts` decide about each, over signed tokens. See
[Test it](docs/guides/auth0.md#test-it).

Added, the editor says what each public name is where you write it: every field of a contract, an option or an answer, with its
default, and an example with its guide on each function a project calls, compiled by Nube's own type check. In the web app,
`api.notes.get` shows what the operation does, its address, the scopes it asks for, each error it lists and the file that declares
it, and `api.notes` shows its name, `NotesClient`, instead of all its methods.

Added, `@arbol-ai/nube/auth0/react`: `auth0Session` signs people in to the web app with Auth0, from the few settings that
`app/auth.tsx` holds. It works over Auth0's own SDK, `@auth0/auth0-spa-js`, an optional peer, which renews a token in a hidden frame
and keeps none in the browser's storage. [The guide for Auth0](docs/guides/auth0.md) says what to create there.

Added, `@arbol-ai/nube/clerk/react`: `clerkSession` signs people in to the web app with Clerk, from the publishable key that
`app/auth.tsx` holds. It works over Clerk's own SDK, which the page loads from your instance with `@clerk/shared`, an optional peer, and
sends whoever still has to choose an organization to do it. [The guide for Clerk](docs/guides/clerk.md#sign-people-in-to-the-web-app)
says what to allow in `public/_headers`.

Added, `@arbol-ai/nube/workos/react`: `workosSession` does the same with WorkOS, over its own SDK, `@workos-inc/authkit-js`, an optional
peer. `domain` is that of WorkOS's Authentication API, so that what renews a session is a cookie no script reads. `false` says that there
is none, as in WorkOS's staging, and the browser's storage then keeps it.
[Set the domain before the first real person signs in](docs/guides/workos.md#sign-people-in-to-the-web-app).

Added, `@arbol-ai/nube/react`: `defineSession` answers who uses a web app, the same for every identity provider. It starts the sign-in
once, shows a page with a button when one fails, and keeps every tab for the same person: a sign-out in one hides the others at once,
and each starts again when somebody else signs in. When a person comes
back to the page with Back, it is as they left it, with what they were writing, once the provider answers a new token for them. A
provider without an entry is [an object with four functions](docs/guides/web-apps.md#another-provider) over its browser SDK.

Added, the browser client renews a token the API refuses. `getAccessToken` receives `{ forceRefresh: true }`, once for every call
refused meanwhile, and each call is sent once more with the new token, a write too: Nube refuses a token before the operation runs.
It may also answer `null` when nobody is signed in, and the call fails with `UNAUTHORIZED` and sends nothing. A function that takes
no argument keeps working. `beforeRequest` and `afterResponse` run for each request, so twice for a call sent again. See
[When the API refuses the token](docs/guides/web-apps.md#when-the-api-refuses-the-token).

Added, lists of numbers and of booleans in a query string: `years: t.Array(t.Integer())` reads `?years=2025,2026` as numbers.
Such a `GET` was published, and then refused every call that sent the field. The browser client sends them too, and
`queryKind`, of `/names`, answers `'list'` for them.

Added, the fields beside a byte body, in the query or in a header, read as a `GET`'s do: an integer, a number, a boolean or a list
of them. Only text passed before.

Added, the span of a request says which route it reached and how it ended when it is refused too, or is answered by a route
outside a version, a document or a preflight. It was named by its method alone, with no code. The span of each tool call and of each
task says its own outcome, and an MCP request that carries several is a failure when one of them is.

Added, the reason a credential was refused, for you and never for its caller: `GET /api/v1/notes  401 UNAUTHORIZED (aud)` under
`vp dev`, and `reason` in `nube.admission.rejected`. See [Troubleshooting](docs/guides/identity-providers.md#troubleshooting).

Added, `nube.webhook.rejected` with the `reason` a delivery was refused. A wrong secret left nothing in the log. See
[When a delivery is refused](docs/guides/webhooks.md#when-a-delivery-is-refused).

Added, a mistake of the project that only a call shows is logged as a `ProjectError`, whose message names the operation, the field
and what to write, and never a value: an answer its `output` does not declare, an error `errors` does not list, a binding without its
secret, a service's answer or a webhook's event that its schema does not describe. A deployed Worker withheld it, and answered
`INTERNAL_ERROR` with nothing to correct. `nube.unexpected` names the operation too.

Added, an error's `dataSchema` takes its fields alone, as `input` and `output` do: `dataSchema: { issues: FieldIssues }`.

Added, `problemTypes` in `nube.config.ts`: what the `type` of a problem starts with, such as the page that documents your errors.
A service whose installed clients already know its failures by other addresses keeps them. See
[The address of a problem](docs/reference/wire-formats.md#the-address-of-a-problem).

Added, a handler says what exists and who has a role on it, to WorkOS or to whoever decides in `access.ts`: `access.register`,
`access.unregister`, `access.grant` and `access.revoke`. A type states its `actions`, its `roles` and the `parent` it is in, and the
compiler holds each call to them. A write that is repeated ends as it did the first time, the writes of one request run six at a time,
and someone who is not of the organization answers `INVALID_INPUT` with the correction `NOT_IN_ORGANIZATION`. A role that is given takes
the place of any other, an owner's too: ask first [whose it is](docs/guides/access.md#let-people-share). See
[Say what exists and who has a role](docs/guides/access.md#say-what-exists-and-who-has-a-role).

Added, a handler asks what a page needs to know of one resource: `access.listActions('project', id)` answers what the caller may do
to it, and `access.listPeople('project', id, 'read')` everyone who may, with their role there and their names and emails when WorkOS, or
whoever decides, knows them. See [Show who has access and what will work](docs/guides/access.md#show-who-has-access-and-what-will-work).

Added, `access.list` needs no parent for a type that `access.ts` says is directly in the organization, such as
`workspace: { actions: ['read'] }`.

Added to `createTestWorkos`, who has access to what. `roles` says what each role lets people do, `register`, `grant` and `group` what
there was before the test, and `sessionOf('user_ANA')` is the session of anybody, in another organization too. It answers whatever
`access.ts` asks and writes, so a test shares a project as one person and opens it as another. See
[Check it](docs/guides/access.md#check-it).

Added to `workosAuth`, why it refuses a credential, for the log alone: `401 UNAUTHORIZED (membership)` of somebody who left the
organization, `(client_id)` of an application you do not list. [One table](docs/guides/workos.md#when-a-caller-is-refused) says what
each reason means and what to do. A key that WorkOS answers without its id is now `UPSTREAM_UNAVAILABLE`, not a refusal.

Added, `credentials` in a contract, beside `actorKinds`: what a caller may present, such as `credentials: ['session']` for an
operation that takes a password, which only a person at your own screen types. Any other caller is answered `FORBIDDEN`, over HTTP and
MCP and when a task runs; `tools/list` does not show it the tool, the OpenAPI document lists the schemes of those credentials alone,
and the log says `credential`. The span of a call says why its credential was refused too, as `nube.reason`, a task's included.
`workosAuth` says of each caller whether it presented a `session`, a `consent`, the token of a `machine` or an `api_key`;
`principalOf` says `machine` of a client that acts for itself; a verifier of yours states `credential` in its answer. An operation
that asks refuses a caller of whom nobody says it. A handler reads `authority.credential`. The build refuses what nobody could call:
a tool for a session alone, or `actorKinds: ['service']` with `credentials: ['session']`. See
[Choose what a caller may present](docs/guides/authentication-and-scopes.md#choose-what-a-caller-may-present).

Added, `principal`, `accessToken` and `apiKey` say why they refuse a credential: `{ refused: 'tenant' }` in place of `null` puts that
name in the log, `401 UNAUTHORIZED (tenant)`, and its caller still learns nothing. It is a name you write, never the value of a claim.
Code that calls the `accessToken` or the `apiKey` of an entry itself passes a refusal on:
`if (!caller || 'refused' in caller) { return caller; }`. See
[Map another issuer's claims](docs/guides/authentication-and-scopes.md#map-another-issuers-claims).

Added, `apiKey` receives `context.expected`, as `accessToken` does: the issuer and the resources the configuration expects, for an
opaque access token whose own service says for whom it was issued. Code that calls the `apiKey` of an entry itself hands it the whole
`context`. See [Admit an API key](docs/guides/authentication-and-scopes.md#admit-an-api-key).

Added, `issuerScopes` in `defineAuth`: scopes of the issuer's own that a client has to ask for beside yours, such as one that puts the
organization in its token. The protected-resource metadata and every challenge name them, since an MCP client asks for what those name
and for nothing else, and no caller needs to hold one. Before, that took a `challenge` and `resources` of your own. See
[OAuth discovery](docs/guides/authentication-and-scopes.md#oauth-discovery).

Added, `defineAuth<IdentityEnv>(…)` names the environment a verifier reads, for a package that several services share. A package has
no environment of its own, so the compiler refused the verifier there. See
[Share it between services](docs/guides/identity-providers.md#share-it-between-services).

Added, the standard errors in Spanish: `messages` of `#nube/errors` holds them beside the English, so `messages[error.code].es`
compiles in an application whose own errors have both. No Worker carries them, and the API still answers in English. For another
language keep a table that `satisfies Record<StandardCode, string>`, a type of `/standard-errors`. See
[Show them to people](docs/reference/standard-errors.md#show-them-to-people).

Added, `createTestIssuer`, of `/testing`: it stands in for who issues tokens in a test of whom a project admits. It signs the claims
you write with a key of its own and publishes that key where Nube looks for it, so `tokens.issuer` and `verifier.ts` run as in
production, with no network. See [Testing](.agents/skills/nube/references/testing.md).

Added, `llms.txt`, the page of each operation and `.nube/permissions.md` say who may call, when a contract states `credentials` or
`actorKinds`: `Only a person signed in to this service's own app may call it.` An agent read the scopes, called with them and was
answered `FORBIDDEN`.

Added, `clerkAuth` of `/clerk`: who signs callers in is Clerk, in one line of `verifier.ts`. It admits people signed in to your own web
app, the applications people allow, such as an MCP client, and organizations' API keys, each with what its grant gives now.
`organizationFeatures`, of the same entry, reads the features of an organization's plan. Replace with it the `verifier.ts` that the
guide showed for Clerk, if you copied that one. An API key then acts as its organization, `principal.actorId`, and is
`authority.clientId`; and a machine calls with one of those, since Clerk's own machine tokens name no organization. See
[Clerk](docs/guides/clerk.md).

Added, `createTestClerk` of `/testing`: a stand-in for your Clerk instance, with a person at your web app, an application they allowed
and an organization's API key. Your own `verifier.ts` decides about each, over signed tokens, so its test takes no `verify`. See
[Test it](docs/guides/clerk.md#test-it).

Added, `localPath` in `@arbol-ai/nube/client`: the page of this site that an address names, and `/` when it names none. Follow through
it the `returnTo` of a sign-in, or any other address your code did not write. See
[Take people back to where they were](docs/guides/web-apps.md#take-people-back-to-where-they-were).

Added, `reloadIfReplaced` in `@arbol-ai/nube/client`: a page left open while a deployment replaced its files loads the app again, once,
instead of showing an error. In a project you already have, give it to the router in `app/main.tsx`: `defaultOnCatch: reloadIfReplaced`,
beside a `defaultErrorComponent`. See
[A page left open during a deployment](docs/guides/web-apps.md#a-page-left-open-during-a-deployment).

Changed, two refusals say where to look. Two routes that match one path are named by their files, with the path both match, and two
schemas with one `$id` by the operations that hold them.

Changed, the handler of `createTestHandler` takes any text where `Env` has the one of `bindings.text('…')`, so the `env` of
`createTestWorkos`, `createTestAuth0` and `createTestClerk` fits as it is. A new project's `tsconfig.json` includes `tests`: add it to
yours, and `tsc` checks your tests too.

Changed, the starter signs people in from one file, `app/auth.tsx`. It exports `Authenticated`, `getAccessToken` and `useSession`,
the same three for every identity provider, so a project changes provider there and no page notices. `app/main.tsx` makes the client,
the query cache and the router inside `Authenticated`, so each person in each organization has their own. No build carries the
development token. A project created before keeps working: to have the same, take both files from
[Sign people in](docs/guides/web-apps.md#sign-people-in).

Changed, `vp dev` prints one line for each request and each tool call, named by its route: a request refused, a webhook and a task
have theirs. The `nube.admission.rejected` line, which said the same as JSON, is for a deployed Worker alone.

Changed, OpenAPI and tools write a map, `t.Record`, as the standard does: what each key holds is in `additionalProperties`, and the
pattern of its keys, when they have one, in `propertyNames`. Both were in `patternProperties`, which several generators and hosts do
not read: a client took a map of numbers for one of anything. The value under a key with a line break is checked as any other; it was not.

Changed, `INVALID_INPUT` says what to correct inside a union: `/note/title must be string` for a `Nullable(Note)`, `/blocks/0/url must
be present` for a block whose `kind` is `image`, `/count must be either integer or null`. It said `/note must match a schema in anyOf`,
or listed the fields of every choice. The log says so too of an answer its `output` refuses.

Changed, a route that answers a file states `output: Attachment` alone: `http: { response: 'attachment' }` is no longer needed
beside it. See [Files](docs/guides/files.md), which now shows how to take a file and how to answer one.

Changed, a built Worker does not check its errors again each time it starts: its build did, as it did the rest of the application.

Changed, `/workos` reads answers of up to a megabyte, four times as much, and the log says of a larger one that it
is. It said that the service answered no JSON object.

Changed, the log lines of `access.ts` say which question was asked, in `verb`. A write that had no answer is
`nube.access.write_failed`.

Changed, `createTestWorkos` signs its tokens, so a test proves whom your own `verifier.ts` admits: state the `issuer` and the `origin`
of `nube.config.ts` and hand the calls `workos.env`. What your own code asks WorkOS, and `/workos` does not, goes to the function you
give `workos.fetch`. It was answered 404.

Changed, with `workosAuth` a handler reads in `claims.role` and `claims.roles` the roles the person has now, whatever credential they
presented. They were those of the moment a session was signed, and a consent or a person's API key had none.

Changed, with `workosAuth` a machine has the scopes that its token's `scope` says and its application is granted now. Have it ask for each
one it needs. A token without a `scope` has all that the application is granted.

Changed, `scopeGroups` of `workosAuth` counts for machines and the API keys of an organization too, as for people.

Changed, the log of a deployed Worker says what is wrong with the settings of `workosAuth`: `ProjectError: workosAuth: sessions takes
the issuer of a session and the client ids of the applications it admits.` It withheld that message. A `cacheTtlMs` out of range,
there or in `/api-key`, throws a `ProjectError`, which is a `TypeError`, in place of a `RangeError`.

Changed, an operation keeps its own name for every rule at its former address too; its traces keep the former one. `operation` is
`getNotesSearch` in `verifier.ts`, `context.ts`, a middleware, `meter.ts` and `dimensions`, and the log, the spans and the records of
capture say `getNotesSearchByPost`. A rule that names `getNotesSearchByPost` names `getNotesSearch` instead. See
[Move a route](docs/guides/api-first.md#move-a-route).

Changed, the editor says more, and says it where the mistake is. Each field of a route's contract, of `errors.ts` and of what
`verifier.ts` answers has words, `errors.NOTE_NOT_FOUND` shows the comment you wrote in `errors.ts`, and inside `http: { }` it completes
the four fields there are. A misspelled `input.titel` is one error and no longer two, a field that does not exist lists those that do,
and a wrong entry of `defineScopes` says what to write: `List what a caller may do: notes: ['read', 'write']`.

Changed, `app/routeTree.gen.ts` stays as TanStack Router writes it, unformatted: formatting it took longer than writing it, in
`nube prepare`, in each build and each time `vp dev` found a page. The committed file changes once, the next time it is written.

Changed, a Worker with 1,000 operations starts with some 20 ms less, of the second of CPU Cloudflare gives it. It
built its router twice, the second time to look for a WebSocket at the address of a route in a project with none, and compared the
templates of its routes in a slower way. What `.build()` checks takes half the time, 230 ms in place of 460 with 1,000 operations: in
`nube check`, each time the Worker of `vp dev` starts, and in each file of tests.

Changed, the lint preset and a new workspace no longer say `options: { typeAware: false }`, which is what oxlint does when nobody
says anything. A project that repeats it in a `lint` of its own can take it out.

Changed, the `test` script of a new project is `vp test run --passWithNoTests`. It ran `nube prepare` first, which `vp test` does by
itself: write yours the same way, and each run saves one to two seconds, or five with 400 operations. `typecheck` still prepares,
since `tsc` generates nothing.

Changed, `verify` of a new project checks the types and builds at once, after the contract, the format and the lint. Each step
prints its output whole, a failure of one does not hide the others', and any of them fails `verify`. It takes about a quarter less, with
less than twice the memory. In a project that exists, copy the script and the two tasks of `nube.config.ts` from
[the skill](.agents/skills/nube/references/toolchain.md#keep-commands-in-packagejson).

Changed, `nube prepare`, `nube check`, `vp dev` and `vp build` evaluate the modules of an application as one, and each command once.
Vite answered them one at a time, `nube check` evaluated them twice and a build three times. With 100 pages and as many routes
`nube check` takes 1.3 seconds in place of 2.4, and `vp build` 2.6 in place of 4.6. A project that throws only when it is evaluated
as one is evaluated module by module, and a warning says why.

Changed, `vp build` builds the browser and the Worker with one configuration, Vite's `builder.sharedConfigBuild`, so a plugin in
`vite.plugins` is one instance for both, as it is under `vp dev`. One that keeps something of each build keeps it
[by `this.environment`](https://vite.dev/guide/api-environment-plugins#per-environment-state-in-plugins), and reads
`this.environment.config.build`: `config.build` is the browser's. With `vite: { builder: { sharedConfigBuild: false } }` each build
has instances of its own, and prepares the project again.

Changed, the web client types each route from the file that declares it, where it read the type of the whole application for each
one: the type check no longer grows with the square of the project. With 1,000 pages and as many routes `tsc` takes 12 seconds in
place of 24, and after an edit `tsc --incremental` takes 1.5 in place of 5. With 100 it takes the same. `createClient`, `Api`, `Input` and `Output` of
`#nube/client` are used as before.

Changed, WorkOS, Auth0 and Clerk have a page each, with the same headings: [WorkOS](docs/guides/workos.md),
[Auth0](docs/guides/auth0.md) and [Clerk](docs/guides/clerk.md). [Connect your identity provider](docs/guides/identity-providers.md)
keeps what every provider has in common. It compares the three, and says
[what to change to move from one to another](docs/guides/identity-providers.md#change-provider): no route. Links to its `#workos`,
`#auth0` and `#clerk` still work. WorkOS's says what to create there, how MCP clients and machines call, and why a caller is refused.

Changed, a file that `privateFiles` serves answers `Cache-Control: private, max-age=60`, whatever was stored with it, and `304` to a
browser that asks again and has the current file. See [Link to a private file](docs/guides/files.md#link-to-a-private-file).

Changed, the web starter: a page that failed shows `app/page-error.tsx` in its place, with a button to try again, or those to sign in
and out when the API refuses the session, and a page left open during a deployment loads the new version. A page uses an answer for 30
seconds before asking again (`staleTime`), so the starter's list is asked for once instead of twice, and a search keeps the page and
the focus until its answer arrives (`startTransition`). In a project you already have, copy `app/main.tsx` and `app/page-error.tsx`
from the [guide](docs/guides/web-apps.md).

Fixed, a route generated for the resource a new project comes with, `nube gen route post /v1/greetings`, builds as it is. The starter's id
and schema are in `lib/greetings.ts`, which generated routes share; it had them inside its one route, and the build refused two schemas
named `Greeting`.

Fixed, a `t.Tuple` is published as JSON Schema 2020-12 and OpenAPI 3.1 write it, with `prefixItems`, in the OpenAPI document and in
the output of an MCP tool. It had the form of an earlier version, which a client that validates the document refused.

Fixed, the browser client's types let a page leave out a field with a default wherever it is: in an object below the input, a list,
a map, a tuple, an intersection or a choice of a union, as the published contract said already. Only a schema that refers to itself,
`t.Cyclic`, still asks for each. In a map, the Worker now fills them in too: it refused `{ owners: { ana: {} } }` where each owner has a
`share` with a default.

Fixed, a default keeps its fields called `title`, `description` or `examples` in the rules that a form reads from the browser client,
such as `api.notes.create.input`.

Fixed, `INVALID_INPUT` says what was wrong with a body that is not JSON, not an object or not UTF-8, and with a field that
came in the wrong place. The answer told the caller to correct the fields `errors` lists, and listed none.

Fixed, a key that the pattern of a map refuses, `t.Record(t.String({ pattern: '^note_' }), value)`, answers `INVALID_INPUT` and is
named. It answered `INTERNAL_ERROR`, and such a map had to write `additionalProperties: false`.

Fixed, `INVALID_INPUT` names the fields a contract does not declare when a caller sends ten or more of them. It listed none.

Fixed, `nube check` reads the `events` of an operation as it reads its input and output: it asks for the description of each
field, and finds the `forbiddenWords` they say.

Fixed, a project with an operation that declares `task` passes `nube check`, which asked it to describe the fields of
`getOperationTask` and `cancelOperationTask`, the two routes Nube adds. Both are in the OpenAPI document when that
operation is, so whoever is answered a task finds how to read it.

Fixed, a build refuses a tool that may answer an error whose data is marked `secret: true`, as it refused a task and an error
with `publicData`: an agent reads the data of a failure, which HTTP keeps to itself.

Fixed, the OpenAPI document gives an upload the media types its contract lists in the field that reads `Content-Type`. It said
`application/octet-stream`, which a generated client sent and the route refused. A file a route answers is `*/*`, of any media
type, since its own is in `Content-Type`.

Fixed, the OpenAPI document publishes no response that no operation answers: two errors of one status left one each. An
operation that declares `task` says how it answers `Prefer: respond-async`, and the page of a `DELETE` whose path says it all
no longer lists the failures of reading a body.

Fixed, a tool may be named `fetch`, as ChatGPT looks for one, or `queue`, `then` or any other name the build kept for itself.

Fixed, a schema that says nothing of other fields can be the output of one route and the row of another's list. The build
refused it as two shapes under one `$id`.

Fixed, an issuer whose keys cannot be read, and an answer of `principal`, `apiKey` or `accessToken` that is no caller, are logged.
Every request answered 503 or 401 and nothing said why.

Fixed, a project with `exactOptionalPropertyTypes` in its `tsconfig.json`, which `tsc --init` writes, compiles. It failed in
`.nube/app.ts`, which nobody edits, and wherever a page loaded an infinite query.

Fixed, `createFetch` refuses a path with a `.` or `..` segment wherever the path ends: before a query or a fragment too, as its guide
says.

Fixed, `workosAuth` admits a session whose JWT template adds an `aud`, when it names the project's HTTP API.

Fixed, `access.check` and `access.list` with `workosAccess` answer about the organization itself also when it has an external id of its
own in WorkOS. They asked by the organization's id, which WorkOS then does not know, so everybody was denied. Its resource is found by
its type now, with one more request in each call that asks about it.

Fixed, `access.list` with `workosAccess` answers what `access.check` allows. It could leave out what a person may do by a role further up
than the parent, such as an administrator of the organization who lists the projects of a workspace: WorkOS documents that it does not
list those yet. It asks first whether the caller may do it on the parent, which means on all that is in it, so a list makes three
requests instead of one.

Fixed, `access.list` with `workosAccess`, and `workosConnections`, read every page WorkOS has, up to a thousand records. Both ended
at the first hundred and said nothing of the rest: when a question states no order, WorkOS has the next page in `before`, not in
`after`. `createTestWorkos` pages its lists the same way.

Fixed, the log says which service of `access.ts` or `/workos` gave no answer, and its status: `api.workos.com answered 401. Check
the credential this Worker sends it.` A deployed Worker withheld that message, and `workosConnections` and `workosLogins` logged
nothing.

Fixed, a mistake that stops `nube prepare`, `nube check`, `vp dev` or `vp build` is said with its file, line and column in the source:
what a module throws while it loads, a syntax error, an import that is not found. `nube prepare` said the file alone, and `vp build`
the line of the code Vite makes of it.

Fixed, an import of a name that its module does not export stops `nube prepare` and `nube check`, as it stops `vp build`. They went on
with `undefined`, which a description could then say.

Fixed, `.nube/operations/` no longer keeps the page of an operation that is gone.

Fixed, a page can call `api.operationTasks.get` and `api.operationTasks.cancel`, the routes Nube adds to an application with a `task`.
They were served, and typed as `never`.

Fixed, `vp dev` goes on admitting the development token while another command prepares the project: after a `nube check` or a
`vp build` beside it, every call answered 401 until a file of the project changed. Each command now loads the modules it prepared
itself, for the browser as for the Worker, and `.nube/` holds what the last one wrote.

Fixed, `vp dev` writes the typed client again when what a contract imports changes, such as a schema of `lib/`. The Worker had the
change, and the client kept the types and rules of before until a route changed. The client has a changed contract sooner, in 0.3
seconds in place of 0.7 with 100 pages, and the Worker later, in 0.7 in place of 0.3: it waits until the contract is accepted.

Fixed, a new route that is refused under `vp dev` leaves the others answering. Every call answered 500.

Fixed, a script written in `index.html` runs however `public/_headers` states its content security policy: with `default-src` alone,
with `script-src-elem`, with several policies in a header, in a report-only one, or with an `index.html` that has the line endings of
Windows. The build looked for `script-src` alone, and the script was refused. A policy that states `'unsafe-inline'` stays as it is
written: the hash turned it off.

Fixed, the build of a web app no longer prints a warning about `output.codeSplitting.groups[2]`, which was Nube's own.

Fixed, the MCP server card and the OAuth client document answer `304` to a caller that has the current copy when its tag is weak, as
Cloudflare makes it when it compresses an answer, or comes in a list. They compared it as text.

Fixed, a part of a file that `privateFiles` serves says which bytes it holds, with any `compatibilityDate`, so a browser plays its audio
and video and moves inside them. A range past the end answers `416`, and a download that goes on after the file has changed gets the
whole of the new one. A file stored with a `contentEncoding` is sent as it is stored: it was compressed again.

Fixed, a new project's web app opens in Safari on `http://localhost`, and on a phone through `vp preview --host`: its
`public/_headers` no longer states `upgrade-insecure-requests`, which asked for every file over HTTPS. In a project you already have,
delete that directive from `public/_headers`. `Strict-Transport-Security`, which stays, keeps the deployed app on HTTPS.

## 2.2.0 - 2026-12-24

Added, `FieldIssues`: an error of the project that takes it as the `issues` of its `dataSchema` says which fields to correct,
answered as `errors` like those of `INVALID_INPUT`, in the OpenAPI document and in `ClientError.issues`. The document
says that `errors` has up to 100 fields, not 10; `INVALID_INPUT` still answers the first 10.

Fixed, the OpenAPI document lists an API key only where the operation admits a service. One with `actorKinds: ['user']`
offered it, and then refused it.

Fixed, a folder middleware that catches what failed behind it and throws one of its errors answers that error. The caller
read `INTERNAL_ERROR`.

Fixed, `workosAuth`, `workosAccess` and `authzenAccess` ask once more, within the same time, a service that answers 502, 503
or 504 or drops the connection. One such failure answered `UPSTREAM_UNAVAILABLE` to a caller with a good credential.

Fixed, `workosAuth` answers `UPSTREAM_UNAVAILABLE` when an introspection does not say whether a token is active, or the
validation of a key does not say whether there is one. The caller read `UNAUTHORIZED`, as if the credential had ended.

Added, `name` to each of the `resources` of `defineAuth`, its `resource_name` (RFC 9728). Without one, the document now has the
service's title, as the default document does, so a client can tell people what they allow.

Fixed, an API key the service admitted before still passes while its address waits for having sent unknown ones. The address
that Workers of other zones all call from is never counted nor made to wait, so a gateway's callers do not wait for each other.

Added, a route outside a version takes `$name` segments: `routes/webhooks/$provider/$account.post.ts` answers
`POST /webhooks/<provider>/<account>`. A route, and the `secret` and `verify` of `webhook`, read the values in `params` of their
context. See [One address for each account](docs/guides/webhooks.md#one-address-for-each-account).

Added, `unless` to a tool: a feature whose organizations are not offered it, the opposite of `requires`. Two tools may have one
name when a feature decides which of them an organization is offered, so an agent finds one tool with the input that
organization uses. See [Offer one tool or another](docs/guides/features.md#offer-one-tool-or-another).

Added, `publicData: true` to an error of the project: its problem carries the `data` of its `dataSchema`, declared in the OpenAPI
document and read by `ClientError.data`. No other error's data goes in an HTTP answer, as before.

Changed, an unknown API key counts as one call of its address against `rateLimit`, not as twenty. With a limit under twenty,
one mistaken key made every caller of that address wait a minute.

Added, `undescribedFields: true` to an operation: its input and output keep fields without a description on purpose, as a tool
whose published texts must not change. `nube check` still refuses them in any other.

Fixed, a query value that is not of its field's kind, such as `?active=yes`, or a field sent twice, names the field in the
`errors` of `INVALID_INPUT`.

Fixed, `workosLogins` tells one seal of a login from the next by its date when the Vault gives it an empty version, and
`opened` answers for another account when the login of the first connection cannot be read. It threw.

Added, a warning when `vite.lint` of `nube.config.ts` does not extend Nube's preset, and so drops its guardrails.

## 2.1.0 - 2026-12-24

Fixed, `workosLogins` of `/workos` types its options with the project's own `Env`, as the rest of the entry does. The published
types had lost it, so `apiKey: (env) => env.WORKOS_API_KEY` did not compile in a project.

Added, `sessions.jwksUri` to `workosAuth`: where WorkOS publishes the keys that sign a session, for a Worker that is not to
look for them in the issuer's metadata.

Fixed, a field made with `Nullable` is described by the schema it was given, so `nube check` and the OpenAPI document find it.

## 2.0.0 - 2026-12-23

Breaking, names say what they do. Nothing else changes in them:

| Before                                       | Now                                                      |
| -------------------------------------------- | -------------------------------------------------------- |
| `sharedScopes` in `nube.config.ts`           | `externalScopes`: the scopes of other services           |
| `discovery.references` in `nube.config.ts`   | `discovery.llmsTxt`                                      |
| `listSeek(query)`                            | `listRange(query)`: which rows a page reads              |
| `recordScope(kind, id)` of `/client`         | `oneAtATime(kind, id)`: writes of one record, in a queue |
| `defaultSchema(schema, value)` of `/schemas` | `withDefault(schema, value)`                             |
| `@arbol-ai/nube/projection`                  | `@arbol-ai/nube/names`                                   |
| `retryAfterSeconds` of `/body`               | `retryAfterSeconds` of `/fetch`                          |
| `rawBody`, `text` and `json()` of a webhook  | `body` and `event`                                       |

Breaking, the secrets of the account's store are named once, in `secretsStore: { id, secrets: ['PAYMENTS_KEY'] }` of
`nube.config.ts`, and each is a binding of that name. It takes the place of `secretsStore: id` with a `storeSecret()` for
each secret in `env`.

Breaking, an environment apart, such as `preview` or `staging`, no longer inherits a secret of the account's Secrets Store nor
a client certificate: they have one value, so a Preview that read production's acted as production does. Its build names each
one until `environments.<name>.env` declares the environment's own, or `false` to leave it out, as with a database. One error
now names every binding to declare. See [Bindings per environment](docs/guides/bindings.md#bindings-per-environment).

Breaking, a queue carries its Worker's name, as a Workflow does: `queues/reminders.ts` of a service named `clinic` consumes
`clinic-reminders`, and `clinic-staging-reminders` in an environment named `staging`. Two services of an account no longer
share a queue because their files have the same name. A queue that exists already keeps its name when `env` binds it:
`REMINDERS: bindings.queue({ name: 'reminders' })`.

Added, a queue states how it delivers beside the code that consumes it, as a cron states its schedule:
`export const consumer = { maxBatchSize: 10, maxRetries: 5, deadLetterQueue: 'reminders-dead' }`.

Breaking, schemas have one way to say each thing: TypeBox's. Gone from `/schemas`: `LiteralUnion` (`t.Enum`), `StripObject`,
`StrictObject`, `LooseObject` and `ExtendObject` (`t.Object` and its `additionalProperties`), `refineSchema`,
`inspectSchema` and `urlSchema` (`t.Refine`), `normalizeSchema`, `transformSchema`, `pipeSchema` and `inputSchema`
(`t.Codec`), and `parseInput`, `parseSchema`, `decodeInput` and `decodeSchema` (`readSchema`, or `checkSchema` to not throw).

Breaking, `credentials` of `@arbol-ai/nube/workers` is gone. It read an organization's credential from a Durable Object of one
particular shape. Read a credential where the project keeps it, and check the organization it names.

Added, `@arbol-ai/nube/fetch`: `createFetch` is a `fetch` for one service that is not yours. It bounds each call in time and
size, checks the answer against a schema, never follows a redirect with the credential, and throws an `UpstreamError` that
callers of the API read as a standard error. See [Call a service that is not yours](docs/guides/calling-services.md).

Added, `@arbol-ai/nube/encryption`: `encrypt` and `decrypt` keep in your own database the credentials your customers give you,
as JWE that only your key opens and only for the organization that gave it. See
[Keep a customer's credential](docs/guides/encryption.md).

Added, `@arbol-ai/nube/files`: `privateFiles` signs links that open one file of an R2 bucket until they expire, and serves
them. See [Private files](docs/guides/files.md).

Added, `@arbol-ai/nube/portal`: `portalSession` is a session with a website that has no API. It keeps the site's cookies as a
browser does, reaches only the addresses the project admits, answers each redirect, bounds each request in time and size and
never sends a form twice. It uses `tough-cookie`, an optional dependency. See
[A website without an API](docs/guides/provider-integrations.md#a-website-without-an-api).

Added to `/workos`, `workosConnections` and `workosLogins`: the accounts an organization connected at another service and their
logins, with WorkOS as the only record. They choose the account a call uses, ask WorkOS again when it does not answer, and
refuse a login that is not the account's own. See
[The accounts an organization connected](docs/guides/provider-integrations.md#the-accounts-an-organization-connected).

Added to `/testing`, `createTestWorkos`: a stand-in for WorkOS with every kind of caller and the accounts an organization
connected, so a project tests its verifier, the choice of an account and its login with no network. See
[Testing](.agents/skills/nube/references/testing.md).

Added, a route that changes its method or its path keeps answering where it was: a file at the former address exports the one
it became, `export { default } from './search.get'`. See [Move a route](docs/guides/api-first.md#move-a-route).

Added to `/workos`, `credentialOf(claims)`: whether a caller came by a person's session, an application they allowed, a machine
or an API key.

Added, `webhook` receives senders that do not sign with Standard Webhooks, with `verify`, `verifyHmacSignature` and
`verifyTimestampedSignature`; checks what an event is, with `event`; and reads a secret that comes later, as a Secrets Store
binding's does. See [Receive and send webhooks](docs/guides/webhooks.md).

Added, `Timestamp`, `LanguageTag`, `TimeZone`, `Metadata` and `Nullable` to the
[shared schemas](docs/guides/schemas-and-validation.md#shared-schemas).

Added, the build admits each script written in `index.html` by its hash, in the `script-src` that `public/_headers` states: a
script that sets the color scheme no longer needs `'unsafe-inline'`.

Added, `forbiddenWords` in `nube.config.ts`: words the contract must never say, such as the name of the provider the service
runs on. `nube check` refuses a route, an MCP tool or an error that says one. See
[Keep the provider's name to yourself](docs/guides/provider-integrations.md#keep-the-providers-name-to-yourself).

Added, how to name what the framework does not: a field by what its value is (`dueOn` for a day, `sizeBytes`, `priceMinor`),
a window of time, and the tables, columns, indexes and constraints behind them. See
[Fields](.agents/skills/nube/references/conventions.md#fields) and
[Name tables and columns](docs/guides/database.md#name-tables-and-columns).

Added, an API key that `apiKey` does not know counts against the address that sent it, when the project names a
`rateLimit`: an address that keeps inventing keys waits a minute without the provider being asked. Each invented key used
to spend a call of the provider's own limit, which every sign-in shares.

Added, `operation` in what `accessToken`, `apiKey` and `principal` see: the operation a request reaches, by its name. A rule
that compares `request.url` misses `/v1/note%73`, which reaches the same operation as `/v1/notes`.

Changed, the first page of a web app asks for six files however large the app is: React and TanStack, the other packages,
the app's own code, its styles and two small ones. A dashboard of 53 pages asked for 51. A project that states
`codeSplitting` keeps its own.

Changed, of the 100 files Cloudflare lets a browser keep without asking, the first page's come first and then those most
pages share, where the largest came first. In that dashboard, a page opened again asks about some 20 files, not 85.

Fixed, `Input<'listNotes'>` of `#nube/client` is what the client's method takes: a field with a default may be left out and
a path field is text. It was the input the handler receives, where a default is already there.

Changed, a read of `#nube/client` that fails for a moment, such as an outage or a lost connection, is asked once more. A
declared refusal is not, and neither is a write.

Added, `queryOptions` of `#nube/client` takes Query's own `skipToken` for a query that waits until the page knows what to
ask, such as in a closed dialog.

Changed, `#nube/client` holds each input's rules without its descriptions, examples and titles, which no form reads: the
browser of a service of 117 operations downloads 24 kB of contract, compressed, where it downloaded 73.

Changed, a route outside a version may live below the API's base path: `routes/api/webhooks/lab-results.post.ts` answers
`POST /api/webhooks/lab-results`, so a webhook keeps the address its provider already calls. `/api` itself, its versions
and its documents stay the API's. See [Receive and send webhooks](docs/guides/webhooks.md).

## 1.0.0 - 2026-12-23

Nube, Spanish for "cloud", is what a service starts with: `@arbol-ai/nube` and `create-nube`, both at 1.0.0.

Added, wildcard grants: `notebook:*` covers every scope of a namespace and `notebook:notes:*` every scope of a
resource, wherever a caller's scopes are checked. `scopeGroups` in `workosAuth` lets one permission, such as
`integrations:*`, cover several services. An operation still requires whole scopes. See
[Declare required scopes](docs/guides/authentication-and-scopes.md#declare-required-scopes).

Changed, a Worker does less to start: `vp build` checks every rule of the application, and the Worker it bundles no
longer checks them again each time it starts. A project of 113 routes started with about 40% less work, measured in
workerd; the fewer the routes, the smaller the difference. Cloudflare refuses a deployment that takes more than a second
of CPU to start (error 10021). Nothing to configure, and `vp dev`, `vp test` and `nube check` check as before.

Added, callers who sign in with WorkOS:

- `workosAuth` from `@arbol-ai/nube/workos` is the whole `verifier.ts` of a service whose callers use WorkOS: AuthKit
  sessions, the tokens of applications a person allowed, machines and API keys, each with what WorkOS says is left of
  its grant on that very request. `workosAccess` moved there from `/access/workos`. See
  [WorkOS](docs/guides/identity-providers.md#workos).
- `defineAuth({ accessToken })` replaces Nube's check of a JWT with the project's own, for a provider with several
  issuers. `apiKey` and `accessToken` answer an `Admitted`, the type that was `ApiKeyPrincipal`. What either throws is
  logged as an unexpected error: a mistake in a verifier looked like an outage. See
  [Verify a token yourself](docs/guides/authentication-and-scopes.md#verify-a-token-yourself).
- `nube check` counts the routes in OpenAPI and says when none is, and `--json` has `openapi` for each route and tool.

A [separate machine issuer](docs/guides/identity-providers.md#use-a-separate-machine-issuer)
can serve scoped HTTP routes that explicitly allow services. Configure the audience and client
to organization bindings in `tokens.machine`. Named environments opt in separately. Hand-built
handlers now retain the default invocation types for `auth`, `claims` and `authority`.

[Optional entries](docs/reference/exports.md#entries) add `apiKey` and `authJwt` policies for `defineAuth`,
`http.cors` for HTTP operations, a standalone `cors` wrapper and a signed `webhook` route.
CORS and key caching are off by default.

Breaking, one configuration file:

- `nube.config.ts` configures the whole project: `export default defineConfig({ … })`, with `defineConfig` from
  `@arbol-ai/nube/config`. It takes the options of the Vite plugin, and anything the project adds to Vite+ under `vite`.
  `vite.config.ts` keeps one line, `export { default } from './nube.config';`, because Vite+ looks for its
  configuration under that name. The plugin and the `/vite` entry are removed: move the options over,
  and drop `cloudflare()`, `react()`, `fmt`, `lint` and `staged`, which `defineConfig` brings. `storeSecret` and
  `NubeOptions` come from `/config` too.
- TanStack Router is the one router of a web app: a project with an `index.html` needs
  `app/routes/__root.tsx`, and the `router` option is removed.
- `/config` no longer holds the composition helpers for generated code: `bindRoute`, `bindTool` and
  `bindContext` come from `@arbol-ai/nube/bind`.
- `/webhooks` is now `/webhook` and speaks Standard Webhooks alone. `verifyHmacSignature`,
  `verifyTimestampedSignature` and `DEFAULT_TOLERANCE_SECONDS` are removed: verify a sender with a scheme of its
  own, such as GitHub, Slack or Stripe, with that sender's SDK in a plain route.
- `defineHandler({ ...contract, handler })` and `defineTool({ ...contract, handler })` are the only forms. The
  handler as a first argument is removed.
- A route says `errors: ['NOTE_NOT_FOUND']` and answers one with `throw errors.NOTE_NOT_FOUND()`. It was
  `failures: ['NOTE_NOT_FOUND']` and `return fail('NOTE_NOT_FOUND')`, two more words for what `errors.ts` declares,
  and a forgotten `return` let the handler go on. A thrown error ends the call from any depth and rolls a
  database transaction back. The same holds for `defineTool`, `defineMiddleware` and `defineContext`. A byte
  body's `read()` answers its bytes or throws. `OperationError` replaces `Failed`, `ClientError` replaces
  `ClientFailure`, `/standard-errors` with `STANDARD_ERRORS` replaces `/failures`, `errors.json` replaces
  `failures.json` and the lint rule is `nube/throw-error`.
- An MCP tool states its name, `mcp: 'get_note'` or `mcp: { name: 'get_note', idempotent: true }`. `mcp: true`
  and an object without `name` are refused.
- `defineHandler`, `defineTool` and `defineAuth` refuse any field they do not know. A misspelled `permissions`,
  `requires` or `actorKinds` used to leave the route on its default access without a word.
- `bindRoute(base, handler, { method, path, name, middleware? })` takes what a filename gives as named fields.
- `ClientFailure`'s constructor takes `{ requestId, issues?, detail? }` as its third argument.
- `@arbol-ai/nube/oxlint` refuses names that fit anything, such as `data`, `item`, `result`, `handle` or
  `utils.ts` (`nube/no-generic-name`), functions that cost more than 15 points of cognitive complexity
  (`nube/cognitive-complexity`), more than 3 nested blocks or callbacks and more than 4 parameters. See
  [Code a reader follows once](docs/guides/lint-and-format.md#code-a-reader-follows-once).
- `nube skills --json` answers `{ linked }`, and no longer cleans links under `.codex/skills`.
- The optional peers are `vite-plus` ^1.11, `@cloudflare/vite-plugin` ^2.2.2 and `cf` ^1.3; their betas are no
  longer supported. `@vitejs/plugin-react` is a dependency of the framework.

- `pages/` is gone: everything HTTP lives in `routes/`. Move `pages/hooks/lab-results.post.ts` to
  `routes/hooks/lab-results.post.ts`, and a file without a method, such as `pages/status.ts`, to `routes/status.get.ts`.
  The addresses stay the same. A file below `routes/v1/` is the API, and one outside a version is a function of the
  request with no token, as pages were. `defineHandler` outside a version stops the build, so an API route is never
  left open by its folder. In code composed by hand, `ProjectPage` and `PageMethod` are `PlainRoute` and
  `PlainRouteMethod`, and `createProjectWorker` takes `plainRoutes`.
- A project no longer writes `export type Scope = ScopeOf<typeof Scope>` nor `export type Feature =
  FeatureOf<typeof Feature>`: delete those lines. Where a type is needed, `ScopeName`, `FeatureName` and
  `ResourceName` from `@arbol-ai/nube` are the names the project defined. They replace `ScopeOf`, `FeatureOf`,
  `ResourcesOf`, `RegisteredScope` and `RegisteredFeature`.
- `@arbol-ai/nube/oxlint` refuses `function` declarations and braces around a single `return`. Write
  `const isSlotHeld = (slot: Slot) => …`. A generator, an overload and a function that reads `this` keep their form.
- `nube.*` log lines are warnings, and the error beside them is logged as an error with its class and stack. Update an
  alert that filtered `nube.*` lines by the error level. An error class of your own, such as `ProviderError`, is named
  in them without listing it.
- `create-nube` and `nube init` create a Bun and Vite+ workspace with the app in `apps/<name>`. `--no-monorepo` creates
  one project, as before. `nube init` installs with Bun unless `--package-manager` says otherwise.

Added, one file for each piece of Cloudflare:

- `workflows/process-lab-request.ts` is a Cloudflare Workflow: Nube exports its class, binds it as `env.PROCESS_LAB_REQUEST`, typed by
  its `run`, and starts it on the schedule it exports as `cron`. `durable-objects/health-records.ts` is exported over SQLite
  and bound as `env.HEALTH_RECORDS`, and `queues/reminders.ts` is sent to with `env.REMINDERS`, with nothing in
  `nube.config.ts`. What a project already states keeps working and wins.
- An environment apart consumes queues of its own, `reminders-staging`, instead of none. A Worker Preview has no Workflow
  and consumes no queue, so using either binding there throws an error that says so.
- **An email module declares its address**: production's deployment routes `email/help@example.com.ts`'s address to the
  Worker. A project that states an `email` trigger keeps its own. Where the dashboard already routes the address, deploy
  once from your machine to confirm the change.
- `nube gen` writes a `cron`, a `queue`, a `workflow`, a `durable-object` and an `email` handler that run as they are, and
  says how to use each one.
- A Durable Object, a Workflow and an entrypoint class read every binding of the Worker from `this.env`, in a Preview too.
- `examples/` has two Workers that use each piece once, and [CI runs them](examples/README.md).

Added, telemetry you read without setting anything up:

- `vp dev` prints one line for each request, tool call, cron, batch, email and Workflow step, with its result and its
  time, shows each error whole, and names Cloudflare's Local Explorer, which has their traces.
- Each step has a span of its own in Workers Traces: authentication, features, access, context, middleware, the handler,
  each call of an MCP batch, each cron module and each Workflow step.
- [Workers Issues](https://developers.cloudflare.com/workers/observability/issues/) is on. An unexpected error reaches it
  with its class and stack, so one bug is one issue, and without a message that may hold data. See
  [Observability](docs/guides/observability.md).
- An output its schema refuses, and a malformed attachment, name the field at fault in the error.

Added, a contract the compiler and a coding agent can follow:

- A handler's answer is typed by its `output`: `object: 'note'` needs no `as const`, in a list's `.map()` either.
- **Breaking, for the type check alone:** it now refuses what used to compile and answer `INTERNAL_ERROR`: a field
  the output does not declare, such as a column left in a query's row, and an error thrown without listing it in
  `errors`. A route without `description` and a misspelled field of `mcp` or `http`, which the build refused or
  ignored, stop there too.
- A refusal of `nube check`, `nube prepare`, `vp dev` or `vp build` starts with the file it is about, without the frames
  of Nube and Vite. With `--json` it is `{ "error": "…" }`.
- `nube check --json` lists `routes` besides `tools`, each with its file.
- `nube gen route` writes what the conventions say of a collection and its members: a page of a list, a 201, a delete, an
  action, with a handler that throws until you write it. The first route of a resource also writes `lib/notes.ts`, the id and the schema the others import.
- `nube prepare` and `nube check` write the route tree of the pages. A page just added failed the type check until
  `vp dev` or `vp build` ran.
- A web app's build refuses a group in `invalidates` that the client does not have, which refreshed nothing, and the
  type check an `access.id` that is no input field.
- `#nube/client` exports `Input<'createNote'>` and `Output<'getNote'>`, the types of one operation, and the client's
  inputs read as plain objects in an editor.
- **Breaking:** a schedule names its weekday, `MON`, and Nube refuses a number: Cloudflare counts from 1, Sunday, where
  most crons have Monday, so `0 8 * * 1` ran a day early. The refusal says the name the number stands for.
- [Choose where data lives](docs/guides/bindings.md#choose-where-data-lives) compares the stores, and shows a list in KV.
- The installed skill holds the guides and the reference in `docs/`, for the version installed. A new project's
  `AGENTS.md` points there and says where files go and in which order to work; its project skill, which repeated it, is
  no longer written.
- The skill's `Stop` hook runs `nube check` and `tsc` before the lint. Copy it again if you use it.
- The OpenAPI document keeps the `oauth2` and `apiKey` schemes gateways, SDK generators and MCP servers read, one
  alternative each: `oauth2` for the tokens of `tokens.issuer`, with every scope in its flow, and `apiKey` when the
  project verifies keys. `tokens.authorizationUrl` and `tokens.tokenUrl` state the issuer's endpoints. See
  [Publish an SDK](docs/guides/api-first.md#5-publish-an-sdk).

Added, less to do before the first request:

- The first `vp dev` of a clone writes its development token. `remoteBindings: false` starts it without a Cloudflare
  account when a binding only runs there, such as Workers AI.
- `bun create nube apps/laboratory` adds an app to the workspace it runs in. See
  [Keep every app in one repository](docs/guides/monorepo.md).

Added, access to one resource:

- `access.ts` names resources, their actions and who decides, with `defineAccess`. A route or tool declares
  `access: { action, resource, id }`, and execution asks before the handler runs, over HTTP and MCP: a denial is
  `FORBIDDEN`, and no answer is `UPSTREAM_UNAVAILABLE` or `UPSTREAM_TIMEOUT`. A handler asks `access.check` and
  `access.list`. OpenAPI documents it as `x-access`. The questions are those of the OpenID AuthZEN Authorization
  API 1.0. `@arbol-ai/nube/workos` asks WorkOS FGA and `@arbol-ai/nube/access/authzen` any AuthZEN
  service. See [Decide access to one resource](docs/guides/access.md).

Added, a faster and clearer web app:

- The build keeps React and TanStack in `framework-<hash>.js`, which an edit of the app leaves unchanged, and
  inlines images alone: a small font inlined as `data:` was refused by the starter's content security policy.
- The build writes one cache rule for each file under `/assets/`. **Remove the `/assets/*` rule from your
  `public/_headers`**: it also kept the HTML that answers for a file of another version, for a year, so the app
  stayed broken after a rollback.
- `nube gen route` says every surface its contract serves: HTTP, MCP and the client's call.
- `.mount()` takes every resource module in one call, and the generated application uses it. Workers with many
  routes start sooner and type check with less work.

Fixed:

- The Autumn example of the [metering guide](docs/guides/metering.md#autumn-track-and-check-the-balance) lost usage beyond
  the balance and held back a batch at its first failure. Change a `meter.ts` copied from it.
- `tokens.development: { organizationId }` was refused for want of a `binding`, with a message that named neither.
- A `POST` without a body answered 415 under `vp dev`.
- Two apps started at once, as `vp run -r --parallel dev` does, could claim the same debugger port, and one failed to
  start. Each takes a free one. Set `inspectorPort: 9229` for an editor that attaches to it.
- A call that runs as a task keeps its caller's claims while it runs, in memory alone. `fromClaims` found none
  there, so every feature an operation `requires` looked disabled.

Security:

- **Breaking:** an environment other than production refuses every shared binding that reaches production's
  data: a D1 database by name as well as by id, Vectorize, Pipelines, Workflows, VPC services, Analytics Engine
  datasets, and another Worker's Durable Objects and named entrypoints. Declare the environment's own, or
  `false`. See [Bindings per environment](docs/guides/bindings.md#bindings-per-environment).
- A binding to the Worker's own Durable Object class or entrypoint reached production's objects from a Preview.
  A Preview now uses its own, which needs `compatibilityDate` 2025-11-17 or later, and an environment such as
  `staging` binds its own Worker's.
- **Breaking:** `createMcpOAuth`'s `authorize` takes an `initiator` and `complete` takes the same value as its
  second argument, so a callback someone else started connects nobody's account. `McpPendingAuthorization` keeps
  it. See [Connect to external MCP servers](docs/guides/mcp.md#connect-to-external-mcp-servers).
- A task's result, over HTTP and MCP, is answered only while the caller's token still grants the task's own
  operation. The task routes accepted any scope of any task operation.
- The web starter's `Strict-Transport-Security` no longer covers the subdomains of the project's domain.

Nube no longer bundles an identity provider, a web framework or a database layer. A Worker verifies standard OAuth 2.0
access tokens from the issuer the project names, and a web app is a plain Vite single-page app that
Cloudflare serves as static assets.

Documentation:

- One canonical place per topic. The skill (`.agents/skills/nube/`) holds what an agent decides and must
  never do; `docs/reference/` holds the exhaustive options and API; `docs/guides/` holds walk-throughs. Where
  both covered a topic, the other now links to it: the skill's identity, MCP input and output, web app,
  lint rule, Durable Object and standard failure sections point to the guides, and the guides' house style,
  list and naming paragraphs point to the skill's API conventions. Standard failures have one table, in
  `docs/reference/standard-failures.md`. The skill links to guides by absolute repository URL, since `docs/`
  does not ship in the package.
- Corrected: the architecture page no longer describes a transaction per call; `NOT_FOUND` is answered only
  for an unknown path, never by a handler; the ids guide describes the counter and random bits of each id; the capture switch is independent of `observability`, not of `telemetry.enabled`;
  `NubeTasks`, not `Service`, is the reserved Durable Object export; an organization id starts with a
  letter or digit; skill examples declare `object` on `Note`, use `NoteId.schema` as input and return named
  values.

Fixed, Previews:

- `nube prepare` reports the requested environment in text and JSON. `nube openapi` uses the
  generated document and no longer names localhost as a Preview's server.
- **Breaking:** Vite now rejects undeclared build modes, just like the CLI. Declare each named
  environment in `environments` before building it. An omitted mode still selects production.

- The `preview` environment always deploys as a Worker Preview (`previewUrls: true`, `workersDev: false`),
  and never adds a custom domain to the production Worker.
- Production keeps the Worker's Preview URLs on once `environments.preview` is declared, so a production
  deploy no longer turns them off. A project's own `previewUrls` setting still wins.
- A Worker Preview names the origin each request reached (`new URL(request.url).origin`), not the configured
  `origin`: Workers Builds injects no deployment URL, the runtime learns no Preview URL, and every Preview has
  a URL of its own, so no build can know it. Cloudflare routes public requests by hostname, so that origin is
  always one of the Worker's own hosts. An environment apart served at a `workers.dev` host and `vp dev` do
  the same. Production and an environment that states its own `origin` keep their configured origin whatever
  host a request names: a Service Binding routes by the binding, so its caller writes the host, and Service
  Bindings reach only deployed Workers. The generated Worker sets the new `requestOrigin` manifest field for the
  former; a Worker composed directly names its configured origin unless it sets `requestOrigin: true`. Protected-resource metadata (`resource`, `resource_documentation`),
  the `resource_metadata` of a `WWW-Authenticate` challenge, OpenAPI `servers`, the MCP resources' URIs and
  icon, the Server Card's `websiteUrl` and `remotes`, the OAuth client document's `client_id`, `client_uri`
  and `logo_uri`, and a task's `Location` all follow it. `http://localhost`, `http://127.0.0.1` and
  `http://[::1]` keep plain HTTP under `vp dev` and in tests; any other host is named by its HTTPS origin.
- The audience a token must carry is `<origin><basePath>` on the API and `<origin>/mcp` on
  MCP. A production token is refused on a Preview, and one Preview's on another and on production, even
  when a Service Binding's caller writes production's host or the Preview's. An identity provider must issue tokens whose audience is the URL the client actually calls; for
  Previews that is each Preview URL, or a custom-domain preview host. `http.audiences` still adds fixed
  audiences, and each audience is compared whole.
- The web app's OAuth client document names its `redirect_uris` at the origin the request reached, so a
  sign-in started on a Preview returns to that Preview. A handler's `oauthClient` takes `redirectPaths`, such
  as `['/callback']`, in place of absolute `redirectUris`.
- **Breaking:** `environments.preview` states no `origin`, and the build refuses one
  (`environments.preview.origin: a Preview names the origin each request reached …`): no build knows a
  Preview's URL, so it named none of them and only changed what the build-time OpenAPI file and the meter's
  events call the service. Remove it. The configured `origin` is production's: it still decides
  production's custom domain, route or `workers.dev` hosting, the build-time OpenAPI file and the CloudEvents `source` of usage events, which identifies the
  service and stays the same in every Preview.
- `tokens.audience` is optional, and Nube no longer sets it. A Worker composed directly states it
  only to pin MCP to one URL, such as a proxy's, and it must then be an HTTPS URL. In a project with `nube.config.ts`, MCP
  clients that reach the Worker through a proxy at another host now get their tokens refused, since the
  Worker sees the URL the proxy fetched; `http.audiences` covers the API alone.

Breaking, directly composed Workers:

- Replace `.operation()` with [`defineHandler` and `bindRoute`](docs/guides/worker-composition.md), or
  `defineTool` and `bindTool` for a standalone MCP tool. File projects already use these declarations.
  Replace `scope` with `permissions`. Multiple entries require all scopes by default. Set
  `scopeMatch: 'any'` to preserve the old builder's default for multiple scopes.

Breaking, tooling:

- `nube review` and `nube hooks` are gone, with the source reviewer, its per-session baselines under
  `.nube/agent-review/` and the installer that merged hooks into `.codex/hooks.json` and
  `.claude/settings.json`. Their checks are now rules of the `nube` oxlint plugin, on in the
  `@arbol-ai/nube/oxlint` preset, so `vp lint`, `vp check` and the editor report them:
  `nube/return-failure` (error), `nube/tenant-filter` (error), `nube/tenant-input` (warning) and
  `nube/no-generated-description` (warning). The tenant rules read the tables with an `organizationId`
  column from `database/` beside the nearest `package.json`, or take them from
  `settings: { nube: { tenantTables } }`; tests, scripts and configuration files are left out. Syntax
  errors are left to oxlint and `tsc`. `nube check` validates only the contract now; its source findings
  are lint's.
- The skill's `hooks/agents.json` runs `vp lint --quiet` after each edit (`PostToolUse`) and before the
  agent stops (`Stop`), and exits with code 2 on an error so the agent sees it. Copy it into a client's
  project settings to use it. Remove the old `nube.js hooks run` groups from `.codex/hooks.json` and
  `.claude/settings.json`, and delete `.nube/agent-review/`.
- A route without a `title` is titled with the first sentence of its description, without its period, in the
  OpenAPI `summary`, the MCP tool's `title` and its Markdown page, instead of a title generated in English
  from its method and path (`Get a note`). Declare `title` to keep the old one. Operation names
  (`routeName`) are unchanged.

Breaking, database:

- `@arbol-ai/nube/drizzle` and `@arbol-ai/nube/postgres` are removed, with the optional peers `pg` and
  `drizzle-orm`. A project reaches Postgres with Drizzle, `pg` and a Hyperdrive binding of its own, as
  [the database guide](docs/guides/database.md) shows; Nube wraps none of them.
- Replace `defineDatabase` and `defineContext(database.open)` with `database(env.DATABASE)` from
  `database/index.ts`. Give Drizzle a request-local `pg.Pool` with `max: 1` for lazy connections
  and return `{ db }` from `context.ts`. A call is no longer one transaction, and there is no `$commit`,
  read-only enforcement, time budget or `<namespace>.organization_id` setting.
- `database.transaction` and `withTenantTransaction`: Drizzle's own `db.transaction(async (tx) => …)`, with
  `where: { organizationId }` in every query. Retries and SQLSTATE classification are gone.
- `TransactionError` and `conflictOf`: catch the write's `DrizzleQueryError` and read the `pg`
  `DatabaseError` in its `cause` (`code === '23505'`, `constraint`) to answer a failure of your catalog.
- `entity`, `computed` and `tenantCodecs`: `createSelectSchema` from `drizzle-orm/typebox`, refined with a
  description, `NoteId.schema` and `format: 'date-time'`, and a function that turns a row into the resource.
- `vp lint` checks `tenant-filter` and `tenant-input` against tables in `database/`.

Breaking, authentication:

- Set `tokens: { issuer }` in `nube.config.ts` to the authorization server that signs the access tokens. The
  Worker verifies each JWT access token (RFC 9068) against the keys that issuer publishes: the signature,
  with asymmetric algorithms only, `iss`, `exp`, `sub` and the audience, which is `<origin>/mcp` for MCP and
  `<origin><basePath>` for the HTTP API. The keys are found through the issuer's OAuth 2.0 or OpenID Connect
  metadata, or at `tokens.jwksUri`. Without an issuer or an `apiKey` only the development token of `vp dev`
  is admitted.
- The caller is read from standard claims: `sub`, `client_id` or `azp`, `org_id` (or `sub`) as the
  organization, and the scopes of `scope`, `scp` and `permissions`. A token whose `sub` is its client is a
  service. For an issuer with other claims, export `defineAuth({ principal })` from `verifier.ts`; for an API
  key or an opaque token, `defineAuth({ apiKey })`. Both return the principal, which is parsed strictly.
- `tokens.resolve` and `defineAuth({ resolve })` are removed. Nube tells the credential apart itself: a bearer shaped as a JWT (three base64url
  segments, the first a JSON header with an `alg`) is verified against the issuer and mapped by
  `principal`; any other goes to `apiKey(key, context)`, which answers the caller, with optional `claims`
  the handler receives, or `null` (`401`). A throw answers `503` `UPSTREAM_UNAVAILABLE`, an answer that is
  not a strict principal `401`, and without `apiKey` such a credential answers `401`. An API key is never
  forwarded as `authority.token`. A `resolve` that checked API keys and verified the issuer's tokens
  itself keeps only its API key branch, as `apiKey`.
- The WorkOS integration of the core is removed, and `workosAuth` takes its place: `verifyWorkOSUser`, `verifyWorkOSMachine`, `verifyWorkOSApiKey`,
  `checkWorkOSResource`, `workosClient`, `activeMembership`, `listMembershipRoles`, the `workos` and
  `workosPermissions` options, the `CLIENT_ID` and `WORKOS_*` bindings, `Invocation.workos` and the
  `@workos-inc/node` dependency. A service that used them configures `tokens.issuer` with its provider's
  issuer, or keeps the provider's SDK in its own `verifier.ts`.
- The generated permission catalog is removed: `permissions.json`, `NubePermissions`, `defineRules`,
  `WebPermission`, `WebPermissions`, the `nube permissions` command and the `--workos`, `--namespace` and
  `--from-catalog` options. Permissions are the scope strings an operation declares; `auth.ts` names them with
  `defineScopes`.
- An operation declares `permissions: ['notes:notes:read']`, a list, instead of `permission`.
- The `/roles` entry is removed.
- Whether a caller is a person or a service is `actorKind` alone. The client a token was issued to is
  `clientId`, on the principal a `principal` or `apiKey` returns, on `authority` and in the capture
  record, instead of `client: { id, class }`: `client.class` (`human`, `machine`, `dcr`),
  `clientClass` and the `TokenClient` type are removed, and so is the check that the two agreed. A
  verifier that returned `client: { id, class: 'machine' }` returns `clientId` and `actorKind: 'service'`.
- A verified principal carries `claims`, the token's verified claims, and no longer `credential` or
  `membershipId`. `InvocationAuthority.apiKeyId` and the `publicScopes` of a verifier's context are removed;
  read `applicationScopes`.
- A task is owned by its organization and actor; neither the credential nor a connection is part of its
  owner.
- `createTestHandler`'s `verify`, the test stand-in for the issuer, answers a token's claims (`sub`,
  `client_id`, `org_id`, `scope`, …) instead of a principal, and admission reads them as it reads a verified
  token's, with the project's `principal` when it has one. A test writes the claims the issuer would sign.
- An unreachable issuer answers `503` with `UPSTREAM_UNAVAILABLE`, never `401`. An `apiKey` reports its own
  unavailable dependency by throwing.
- The protected-resource metadata lists `authorization_servers` only when an issuer is set.

Breaking, web apps:

- Cloudflare serves the web app's build with Workers Static Assets, and `index.html` for any other
  navigation (`assets.notFoundHandling: 'single-page-application'`), without running the Worker. The Worker
  answers first only the paths it owns: the API, the liveness path, OAuth discovery, MCP and `pages/`
  (`assets.runWorkerFirst`).
- The `/web` entry is removed with its sign-in, account and navigation helpers, and so are the `webApp`
  option and the React, TanStack Router and identity peer dependencies. A web app imports its router and its
  identity provider's SDK itself.
- A web app routes its pages with TanStack Router, whose Vite plugin Nube runs: it writes
  `app/routeTree.gen.ts` and splits each route's code. `@tanstack/router-plugin` is a dependency of the
  framework, so a project neither installs nor configures it. The web starter creates its router in
  `app/main.tsx` and states its response headers in `public/_headers`.
- The starter no longer declares the `#database` import or its `tsconfig.json` path; the database guide adds
  them to a project that uses one.
- The web starter sends the development token to its API under `vp dev`, from `.env.development.local`.

Breaking, Worker RPC and the gateway:

- Worker RPC is removed. An operation no longer declares `rpc`: `defineHandler` and `defineTool` refuse it
  as an unknown field. The generated Worker no longer exports the `Service` entrypoint, the configuration no
  longer takes `rpc: { callers }` or `services`, and `.nube/services/` is no longer generated.
  `nube openapi` writes only `openapi.json`; `openapi.rpc.json` and `createRpcOpenApi` are removed.
- The gateway is removed: `gateway.ts`, the `GatewayService` entrypoint, `worker.gateway`, `DelegatedRequest`
  and HTTP delegated over a Service Binding.
- The RPC task methods are removed, and with them `taskStream` and `readTaskStream` from `/mcp/tasks`, a
  task's `connectionId` and `tasks.authorize` in `ApplicationTasks`.
- Capture records no longer carry `rpcCaller`. Telemetry and capture name two surfaces, `http`
  and `mcp`.
- To call another Nube Worker, bind it as an ordinary Service Binding in `env`,
  `bindings.worker({ worker: 'pricing' })`, and call its HTTP API with `env.PRICING.fetch(…)`, forwarding the
  caller's access token, `authority.token`. That Worker verifies the token as any caller's. A project's own
  `entrypoints/` are unchanged.
- The "Worker RPC" guide is removed; the Bindings guide shows the Service Binding and its `fetch`.

Breaking, the public API and the wire:

- The root no longer re-exports what other entries publish (the body readers and safe destinations of
  `/body`, the route resolver of `/http-paths`) or what only the framework uses (token authorization, the
  OAuth metadata and the manifest helpers). The `/internals` entry is removed.
- `createHttpHandler` no longer takes `verify`. A test uses `createTestHandler` from `/testing`, which also
  exports `operationScopes` and `operationMatchesScopes`.
- Routes under `/v<n>/internal` are ordinary routes: the typed client calls them, `scopes_supported`,
  `.nube/permissions.md` and `.nube/operations/` list them, and `openapi: true` publishes them. Leave
  `openapi` off to keep a route unpublished. The capture record no longer has `visibility`.
- A request with neither a body nor a `Content-Type` is the empty input `{}` for every method, which the
  input schema then judges; it answered `415` unless the method was `DELETE`.
- A path served under other methods answers `405` with `Allow` instead of `404`.
- The `401` challenge says `error="invalid_token"` for a refused token and names the operation's scopes in
  `scope`, as RFC 6750 and MCP's scope challenge expect.
- Standard failures carry English titles only: the built-in Spanish titles are removed. A project that
  answers in another language translates the standard codes in its client, or declares `messages` on its
  own errors.

Breaking, earlier in this release:

- The `/v8` entries (`/v8`, `/v8/client`, `/v8/workers`, `/v8/config`, `/v8/project` and `/v8/vite`) and
  the "Serve the Nube 8 contract" guide are removed. A service on them moves to the root entries and
  the native contract, or stays on 10.3.x.
- A problem's `type` is `urn:nube:problem:<owner>:<code>`, such as
  `urn:nube:problem:notebook:note-not-found`; it was a URL under a vendor's documentation site. The
  `code` is unchanged: match on it.
- The runtime inputs (`OutboundRecipientInput`, `VerifiedContactInput`, `ConversationUrlInput`,
  `RUNTIME_INPUT_KEYWORD` and their types) are removed from the root and `/schemas`. They described one
  vendor's agent runtime; a service that uses them keeps those schemas itself.
- `publicDestination` refuses Cloudflare's own hosts only; it no longer lists a vendor's domains.
- The web starter no longer declares a `trustedDependencies` entry for a UI library.

Breaking, lists:

- Lists follow Stripe's contract. The query fields are `limit` (1 to 100, 10 by default), `startingAfter`
  and `endingBefore`, item ids, from `ListQuery(NoteId, { …filters })`; the answer is
  `{ object: 'list', data, hasMore }` from `List(Note)`, named `NoteList`, newest first by id.
  `listSeek(query)` gives the id bounds, order and row count to read from a database, in a shape that fits
  Drizzle's and Prisma's where objects, and `listOf(rows, query)` makes the page; `sliceList` cuts one from
  items in memory. An id keeps its place after its item is deleted, so there is no cursor failure.
- `Page`, `PageInfoSchema`, `PageQueryFields`, `pageLimit`, `cutPage`, `cursorKey` and their types are
  removed, with the `cursor` and `direction` fields and `pageInfo`. The generated client's
  `infiniteQueryOptions` asks each next page with the last item's id while `hasMore` is true.
- The starter's greetings carry `id` and `object`, and its `errors.ts` no longer declares `INVALID_CURSOR`.
- `ListQuery(id, filters?, options?)` and `List(item)` are the two schemas of a list, both PascalCase like
  every schema builder. `ListQuery` returns one strict object with the filters beside the list fields and
  takes the id kind (`NoteId`) or an id schema; a filter named like a list field throws. `List` takes its
  `$id` from the item's (`Note` gives `NoteList`) unless one is given. `listQuery()` is removed.
- A kind from `defineId` carries `object`, the literal schema of its prefix, so a resource declares
  `id: NoteId.schema, object: NoteId.object`.

Breaking, schema names:

- A schema and its type share one PascalCase name, without `Schema`: `EmailAddress`, `PhoneNumber`,
  `HttpsUrl`, `HexColor`, `SignedUrl`, `NamedReference`, `PostalAddress`, `Uuid`, `OrganizationId`,
  `EmptyInput`, `Attachment` (was `AttachmentOutputSchema`), `Failure`, `Principal` and, in their entries,
  `CaptureRecord` and `ExecutionEvent`. Each name is both the schema and its type.
- Schema builders are PascalCase like `t.Object`: `ListLimit`, `LiteralUnion`, `StrictObject`,
  `StripObject`, `LooseObject`, `ExtendObject` and `Result` (was `resultSchema`, now beside the `Result`
  type). Helpers that add behavior or work on values keep camelCase: `inputSchema`, `refineSchema`,
  `listSeek`, `sliceList`.
- `Deleted(NoteId)` replaces `DeletedObjectSchema`: a delete answers `{ id, object: 'note', deleted: true }`,
  named `DeletedNote`.
- `.build()` refuses an operation whose input, output or events carry a `$id` that is not PascalCase.
- `PostalAddress` and `Uuid` describe every field, so a public operation that uses them passes
  `nube check`.

Breaking, OpenAPI:

- OpenAPI is opt-in per route, as MCP is: a route is listed in `/api/openapi.json`, `/api/openapi.yaml`,
  `llms.txt` and the operation pages only when it says `openapi: true`. Without a published route the
  Worker answers the document with `404`, and neither the API's index nor the protected-resource metadata
  links it. `visibility` is removed.
- The generated browser client, `.nube/permissions.md` and `.nube/operations/` keep every route,
  published or not: they are the project's own, never served. `scopes_supported` lists the scopes of every
  route and tool, so a client can ask for what it calls.
- The starter's greetings route says `openapi: true`. `nube openapi` explains, and fails, when no route
  is published.

Breaking, MCP tools:

- `.build()` checks the output of every MCP tool, as it already checked the input. It refuses an array at
  the root of the output with no `maxItems` (answer `List(Item)` with `ListQuery(ItemId)`), a `List` whose
  input takes no `limit` and `startingAfter`, a type JSON has no value for, a `$ref` outside the listing and
  a `pattern` that does not compile. Every refusal names the field, what to write, and the way back: keep
  the route on HTTP and give agents their own tool in `mcp/tools/`.

Scopes:

- `defineScopes` takes a resource and its actions: `defineScopes('notebook', { notes: ['read', 'write'],
  'care-plans': ['approve'] })` names `Scope.NOTES_READ`, `Scope.NOTES_WRITE` and `Scope.CARE_PLANS_APPROVE`.
  An UPPER_SNAKE_CASE name still maps one scope of its own, such as `NOTES_READ_OWN: 'notes:read:own'`, and
  both forms mix in one call. A resource that is not lowercase, an empty action list, a malformed action and
  a name used twice are refused.
- `nube prepare` registers the `Scope` that `auth.ts` exports, so an operation's `permissions` and
  `conditionalScopes` accept only its scopes and the `sharedScopes` of `nube.config.ts`; a misspelled scope string
  is a type error that names the scope. A project whose `auth.ts` exports no `Scope` keeps plain strings.
  `RegisteredScope`, `ScopeEntry` and `ScopeKey` are exported. A mistake in a route's contract is now
  reported against the field that holds it.
- The new [Design scopes](docs/guides/scopes.md) guide covers the format, the action vocabulary, constraints,
  roles, a set of 113 scopes and how the format compares with Slack, GitHub, Microsoft Graph and Stripe.
- Roles live in the identity provider: the scopes guide shows how roles are made from a project's scopes,
  why code never compares role names, how services share one issuer, the token size limit and why there
  are no wildcards. The authentication guide shows a resource check against a provider's API with `fetch`.

Breaking, schemas and tooling:

- The input codecs are built on TypeBox's own `Codec`, `Refine` and `default`. A schema with codecs no longer
  needs an `inputSchema()` wrapper, and `inputSchema(schema, { stripUnknown })` is removed: `inputSchema(schema)`
  answers the schema, and `inputSchema(schema, wire)` is `pipeSchema(wire, schema)`. The other helpers keep
  their names and behavior.
- `readSchema` and `checkSchema` drop the unknown fields of every object that does not set
  `additionalProperties: true` (TypeBox's `Value.Clean`), so a `StrictObject` read back no longer refuses an
  extra field. A route's input still refuses one.
- `nube check` refuses an operation without a description. Every build refuses malformed permissions,
  a malformed `scopeMatch` and an invalid or duplicate tool name. Source checks run in `vp lint`.

Breaking, observability, capture, tasks and the HTTP handler:

- Nube's telemetry switch is removed: `defineTelemetry`, `telemetry.ts` and `TelemetryConfig.enabled`. Nube
  always writes its `nube.*` lines and annotates the Workers span, and the Worker's `observability` settings
  in `nube.config.ts` keep or drop them, per mode, with every other log line and trace: `observability: {
  enabled: false }`, or a `headSamplingRate`. Delete `telemetry.ts`. The switch failure event is gone. The switch read the env per request through `node:async_hooks`;
  the core no longer imports it. A change now takes a deploy instead of an env value.
- Observability is Cloudflare's own. The observers are removed: `Observer`, `ExecutionObservation`,
  `AdmissionObservation`, `telemetry.observers` and `nube.observer.delivery_failed`. the `analytics` option, the
  `NUBE_ANALYTICS` binding and the `@arbol-ai/nube/analytics` entry (`analytics()`, `analyticsEngine()`,
  `ExecutionEvent`) are removed: query Workers Logs and traces, export with `observability.logs.destinations`
  or `traces.destinations`, or write an Analytics Engine data point in your own code. The observability guide
  shows each.
- The `@arbol-ai/nube/diagnostics` entry is removed. `reportUnexpected`, `describeError(error, known?)`
  (which replaces `createDiagnostics(known).describeError`) and `durableCorrelation` come from the root;
  `withDiagnostics`, `createRequestId` and `parseTraceParent` are removed.
- `createWorker` no longer returns `service` or `durableObject`: export your `WorkerEntrypoint` and Durable
  Object classes as they are. The generated Worker exports its Durable Object classes directly.
- Capture takes `send(records, env)`, the project's own code, instead of `sink`. `pipeline()`, `CaptureSink`,
  `available`, the R2 dead letter and payload offload, the record's `payloadRef`, `captureStreamSchema()` and
  the generated `.nube/capture-stream.json` are removed; a stale one is deleted on the next prepare. The
  capture guide shows a five-line `send` to a Basin Pipelines binding.
- An operation's `task` is `true` or `{ ttlMs }`: `task: 'application'`, the `tasks` option,
  `ApplicationTasks` and their receipts are removed, and every task is kept by the `NUBE_TASKS` store. A
  task id takes up to 200 characters. `followTasks`, `MAX_FOLLOWED_TASKS` and `isTaskResult` are removed from
  `@arbol-ai/nube/mcp/tasks`.
- `/openapi.yaml` serves the OpenAPI document as indented JSON, which YAML 1.2 reads as the same document.
- The HTTP handler's `middleware`, `before`, `mounts` and `aroundOperation` options and the `HttpMiddleware`
  type are removed. Folder `_middleware.ts` is the one middleware; plain `routes` and `fallback` serve the rest.
  A project's WebSocket upgrades keep working through the new `http.upgrade` option: they are answered only on
  an admitted origin, and an upgrade handler that throws answers an `INTERNAL_ERROR` problem with the request id.

Breaking, metering and tracing:

- Usage no longer goes to a billing Worker over RPC. Each billable call becomes CloudEvents 1.0 events, sent
  once in one batch after the answer, inside `waitUntil`: `type` is the feature, `subject` the organization,
  `data.value` the units and `id` the event's stable identifier. `BillingService`, `TokenUsage`, `UsageReceipt`, `SpendVerdict`, `LimitVerdict` and the `reportUsage`,
  `reportTokens`, `canSpend` and `checkLimit` calls are removed.
- Everything about the meter lives in `meter.ts`: `meter` in `nube.config.ts` takes only `queue: true`, and refuses the
  old `binding` and `features` with their replacement. A Worker composed by hand passes `meter: { features,
  send, … }` to the builder, `send` required.
- The Worker reads its native span's trace id. Remove project `defineTelemetry` calls.
- Usage events now receive a UUIDv7 from Nube before delivery. Multiple invocations of the
  same tool in an MCP batch share one request id but now have distinct event ids. Update
  validators that expect a 64-character hex value. Retain the original id when replaying
  queued events, including those produced by older versions.

Fixed generated TypeScript for projects with `meter.ts` and no Queue, including Preview builds that
omit the production Queue.

Added, metering and tracing:

- `@arbol-ai/nube/meter`: `meter.ts` exports `defineMeter({ features, send, onEvent, enabled, check,
  onCheckError })`. `features` types every `meter` and `usage.track()` in the project through the generated
  `register.d.ts`. `send` forwards a batch to any provider, once; a failure logs
  `nube.meter.delivery_failed` with the events' ids. `onEvent` enriches or drops each event, `enabled`
  turns the meter off for previews and local runs. `send` is a plain function that calls the provider with
  `fetch`; the metering guide has OpenMeter, Lago and Autumn examples.
- `meter: { queue: true }` in `nube.config.ts` declares the Queue binding `NUBE_USAGE` for `<name>-usage` and
  consumes it in the Worker in batches of up to 100, retried 10 times and then kept in `<name>-usage-dlq`. An
  environment apart from production sends after the response instead. A queue that refuses a batch logs
  `nube.meter.enqueue_failed` with the events' ids.
- A route's `meter` takes a feature's name alone, `meter: 'lookups'`, for one unit per successful call.
- A handler records usage with `usage.track(feature, value)` or `usage.track(feature, { value, properties })`
  and asks the balance with `usage.check(feature, value)`.
- A route's `meter: { check }` asks the meter's `check` before the handler runs. A refusal answers the new
  standard failure `402 USAGE_LIMIT_REACHED`, which OpenAPI lists only for metered operations.
  `onCheckError` decides what a call does when `check` fails or takes over 3 seconds: `allow` (the default)
  or `deny`.
- The Workers trace span of each operation call is named after its route template
  (`POST /api/v1/notes/{noteId}`, or `tools/call <tool>`). It carries `nube.surface`, `organization.id`,
  `nube.outcome` and `error.type`, and an error status for a 5xx. Nube starts no span and runs no
  OpenTelemetry SDK: `traces.destinations` exports over OTLP.
- Capture records carry `usage`: the meter's events for the call, `{ id, feature, value, properties }`, by the
  ids assigned before delivery. Compare them with provider receipts to reconcile spend.
  Added:

- `features.ts` and `requires`: `defineFeatures({ features, resolve })` names the features an organization
  can have turned on (a plan entitlement, a flag, a connected integration) as an UPPER_SNAKE_CASE enum, and
  `resolve` says where the answer comes from; `fromClaims` reads the `entitlements` and `feature_flags`
  claims. A route or tool declares `requires: Feature.CALENDAR_SYNC` (or a list, all required), and a handler
  asks `features.has(feature)`. `resolve` runs at most once per request and only when needed. A missing
  feature answers the new standard failure `FEATURE_NOT_ENABLED` (403, not retryable, `features` listing
  the missing slugs) before the input is read; a failing `resolve` answers `UPSTREAM_UNAVAILABLE`, one over
  three seconds `UPSTREAM_TIMEOUT`. MCP `tools/list` hides the tools whose features are off. OpenAPI documents
  the failure and `x-requires` on such operations, and the operation Markdown states the required features.
  The generator joins `features.ts`'s `Feature` to the application and registers its slugs, so `requires`
  is typed. The guide "Turn features on per organization" (`docs/guides/features.md`) covers claims,
  Cloudflare Flagship, a connected integration and your own database.
- `.agents/skills/nube-contributing/`, the skill for changing the framework itself, beside the
  `nube` skill for projects.
- The provider integration guide has a complete read-only integration without a database.
- `defineScopes` names a project's scopes as an UPPER_SNAKE_CASE enum whose values are the full scopes, typed
  as literals: `Scope.NOTES_READ` is `'notebook:notes:read'`. `ScopeOf` and `Scopes` type them. The starter
  declares `Scope` in `auth.ts`.
- Every problem details body carries `retryable`, the `requestId` that `x-request-id` repeats and, when the
  framework knows the cause, a `detail` that says what to do next: send a token, replace a refused one, the
  scope a token lacks, the route that does not exist. The OpenAPI `Problem` schema describes them.
- Standard discovery, each document with a switch in `discovery: { serverCard, oauthClient, references }`:
  the MCP Server Card (SEP-2127) at `/mcp/server-card`, public and cacheable with an `ETag`; a web app's
  OAuth Client ID Metadata Document at `/oauth/client.json`, a public PKCE client whose `client_id` is that
  URL, redirecting to `/callback` unless `redirectPaths` names others; and `llms.txt` with the Markdown
  references.
- `icon`, the service's icon: the MCP server's, the Server Card's and the OAuth client's `logo_uri`. A web
  app's `public/favicon.svg`, `.png` or `.ico` is the default, and the web starter ships one.
- The skill's [API conventions](.agents/skills/nube/references/conventions.md): paths, names, query,
  body, pagination, status codes, failures and OpenAPI. The skill installs without the package with
  `npx skills add getarbol/nube --skill nube`.
- `verifyAccessToken(token, { issuer, audience, jwksUri })` and `principalOf(claims)` from the root: the
  verification and the claim mapping the Worker uses, for a `verifier.ts` that combines them with its own
  checks.
- The guide "Connect your identity provider" (`docs/guides/identity-providers.md`): what to configure at any
  OAuth 2.0 or OpenID Connect provider (audiences, claims, scopes and clients) so a Worker admits its tokens.
- A new project installs and builds with npm, pnpm or Bun: `npm create nube@latest notebook`,
  `pnpm create nube notebook` or `bun create nube notebook`. `create-nube` scaffolds for the
  package manager that runs it, and `nube init` takes `--package-manager npm|pnpm|bun` (default `npm`).
  A pnpm project gets a `pnpm-workspace.yaml` with the Vite Plus override and the build scripts pnpm 11
  requires a decision on.

Changed, maintained packages and Cloudflare in place of own code:

- `verifyStandardWebhook` verifies with `new Webhook(secret).verify()` from `standardwebhooks`, the
  specification's own package, which `signStandardWebhook` already used. Breaking: its `now` and
  `toleranceSeconds` options are removed; the tolerance is the specification's five minutes either way,
  against the clock. A `v1` signature that is no base64 is now refused as `mismatch` instead of `malformed`,
  and the secret must be standard padded base64 after `whsec_`.

- An MCP batch asks the rate limiting binding once for the messages it carries beyond the first, with
  `limit({ key, delta })`, instead of once per message. Cloudflare decides on the count before the call, so
  the weighted call can take the count past the limit. The initial request still consumes one unit if
  the remaining batch is refused. `vp dev` needs Miniflare with `delta` support (Wrangler 4.157 or later).

- Meter delivery has one reliable path, the queue, with its own retries, delay and dead letter queue: without
  a queue, `send` is tried once after the answer, no longer three times, and a failure logs
  `nube.meter.delivery_failed` with the events' ids. With a queue, a call's events go in one `sendBatch`,
  no longer retried after 200 ms, and a refused batch logs `nube.meter.enqueue_failed` with their ids instead
  of falling back to a direct send. `send` receives the batch the queue delivered, bounded by the consumer's
  `maxBatchSize`, or one call's events, instead of chunks of 100 Nube cut. The `check`, `onEvent` and `usage.track` APIs are unchanged.

- Smaller own code where the platform or a dependency already has it: a bearer token's JWT shape is read with
  `jose`'s `decodeProtectedHeader`; an attachment is held to its length by Workers' `FixedLengthStream` alone
  (a runtime without it, such as Node in tests, sends the body with its `Content-Length` header); the
  three-second deadlines of a feature's `resolve` and the meter's `check` are `AbortSignal.timeout`; the
  development token is compared by SHA-256 digest with `crypto.subtle.timingSafeEqual`; and the Server Card's
  and OAuth client document's text and `ETag` are built once per origin instead of on every request.
- A feature's `resolve` receives `signal`, which aborts when its three seconds are over: pass it to `fetch`.

Changed:

- Every id Nube makes comes from the `defineId` generator: request ids, task UUIDs, capture record ids and
  usage event ids are UUIDv7s that sort by when they were made, also within one millisecond. Request and task
  ids no longer come from `crypto.randomUUID()`, and capture's own UUIDv7 is removed. A task stays readable
  only by the caller who started it. The MCP OAuth `state` stays random, since it must be unguessable.
- `defineErrors` takes a plain English message. Translations are required only for the languages a project
  declares in `ErrorLanguages`.
- The starter deploys with Workers Builds: its README lists the build command, `npm run verify`, and the
  deploy command, `npx cf deploy --prebuilt --mode production`. Its GitHub Actions workflow verifies, runs
  the tests and dry-runs the deploy without Cloudflare credentials, so pull requests from forks run it too.
- The lint and format presets ship as `config/oxlint.js` and `config/oxfmt.js`, with `.d.ts` types, instead of
  `.mjs` and `.d.mts`. `@arbol-ai/nube/oxlint` and `@arbol-ai/nube/oxfmt` are unchanged.
- The framework and the starter use TypeScript 7.1 and target ES2026. The starter's `tsconfig.json` sets
  `target` and `lib` to ES2026.
- The Worker is smaller: it carries no identity SDK, no asset handler and no route tree parser, and the MCP
  SDK is loaded when a request first reaches MCP.
- Imports no longer carry the `.ts` extension, in the framework, the modules `nube prepare` generates,
  the starter and the guides: `import { notes } from '#lib/notes'`. The starter maps `"#lib/*"` to
  `"./lib/*.ts"` and no longer sets `allowImportingTsExtensions`. An existing project keeps working as it is;
  to follow the starter, change that entry of `imports` in its `package.json` and drop the extensions.
- The package's own tests cover token verification against an issuer, scopes, ids, pagination, webhook
  signatures, public destinations and problem details: `bun run test`. They now also cover the MCP OAuth
  client and per-organization `credentials`.
- `@arbol-ai/nube/mcp/oauth` exports `McpOAuthConnection`, the server, resource, issuer, client and scope
  that `McpPendingAuthorization` and `McpOAuthGrant` both hold. Their fields are unchanged.
- The starter no longer pins a package manager: no `packageManager`, no Bun engine and no
  `trustedDependencies`. Its CI sets up Vite Plus with `voidzero-dev/setup-vp` and installs with
  `vp install`, which follows the committed lockfile.
- `@arbol-ai/nube` takes caret ranges of its dependencies instead of exact versions. Its `postinstall` still links the skill when the package manager
  runs it; npm 12, pnpm and Bun run it once the project allows it.
