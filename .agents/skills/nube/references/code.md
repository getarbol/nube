# Readable, fast Worker code

## Choose the verb and object

Name the observable business result. Start with the resource, then the smallest verb that
distinguishes the behavior. Keep an existing public identifier stable even if you improve
a private function name.

| Intent | Good name | Review question |
| --- | --- | --- |
| Filter a collection | `listNotes` | Is an owner or status simply a filter? |
| Read one existing resource | `getNote` | Does a missing or hidden row have a defined outcome? |
| Add a new resource | `createNote` | What identifies an already accepted request? |
| Change selected fields | `updateNote` | Are omission, null and replacement distinct? |
| Remove the resource | `deleteNote` | What happens on a repeated request? |
| Transition with its own effect | `cancelBooking` | Is there a receipt, fee or irreversible consequence? |
| Verify or resolve external data | `verifyLogin`, `lookupAffiliation` | Can this read spend money, expose data or change a remote session? |

Name a helper by what it returns or decides, so a reader never opens it to find out:

| Helper does                       | Name                                  | Not                                    |
| --------------------------------- | ------------------------------------- | -------------------------------------- |
| Lists a page of a resource        | `listNotes(context, query)`           | `readNotes`, `getNotes`, `fetchNotes`  |
| Reads one item, or throws its 404 | `getNote(context, noteId)`            | `readNote`, `loadNote`, `noteData`     |
| Decides a yes or no               | `canPublishNote(note, actor)`         | `checkNote`, `validateNote`            |
| Calls a provider                  | `requestProviderReport(env, id)`      | `callApi`, `doRequest`, `readReport`   |
| Checks a wire format              | `parseProviderReport(body)`           | `processReport`, `handleReport`        |
| Projects public fields            | `presentNote(row)`                    | `formatNote`, `mapNote`, `toDto`       |
| Makes a value out of others       | `createVisit(patient)`                | `visitOf`, `visitFrom`, `newOne`       |

Do not end a helper in `Of`: `idOf` and `textOf` say neither what they do nor what they answer. Look first for whether it is
needed, as a field, a template or the library's own call may say it: `campaign.agent`, and not `idOf(campaign.agent)`. The names
that Nube already publishes so, such as `listOf`, stay.

`bun lint` refuses a declared name made only of such words (`nube/no-generic-name`).
Never use a verb that fits every function: `get`, `set`, `read`, `load`, `fetch`, `check`, `handle`,
`process`, `manage`, `do`, `run`, `execute` or `perform` on their own, and never a noun such as `data`,
`info`, `item`, `object` or `result` as the whole name. Only what stands in for the platform's `fetch` is
called `fetch`. A filename such as `lib/notes/visibility.ts` already supplies context: avoid both
`processData` and `processOrganizationNoteVisibilityDataForCurrentUser`. Keep `id`
local to an unambiguous object. Use `noteId` across a boundary with several IDs.

In a database module, each function says which rows it touches and what it answers:

```ts
// lib/notes/notes.ts
/** The note of this organization with this id. */
export const getNote = async ({ auth, db, errors }: Context<'NOTE_NOT_FOUND'>, noteId: NoteId) => {
  const row = await db.query.notes.findFirst({ where: { organizationId: auth.organizationId, id: noteId } });
  if (!row) {
    throw errors.NOTE_NOT_FOUND();
  }
  return presentNote(row);
};

/** Archives the note of this organization with this id, and answers it as the API shows it. */
export const archiveNote = async ({ auth, db, errors }: Context<'NOTE_NOT_FOUND'>, noteId: NoteId) => {
  const [row] = await db
    .update(notes)
    .set({ archivedAt: sql`now()` })
    .where(and(eq(notes.organizationId, auth.organizationId), eq(notes.id, noteId)))
    .returning();
  if (!row) {
    throw errors.NOTE_NOT_FOUND();
  }
  return presentNote(row);
};

/** A row as the API answers it: `id`, `object` and the public fields, never the whole row. */
export const presentNote = (row: NoteRow): Note => {
  const archivedAt = row.archivedAt?.toTemporalInstant() ?? null;
  const note: Note = { id: row.id, object: 'note', title: row.title, archivedAt };
  return note;
};
```

Not `readNote`, `updateNoteData` or `processNote`: a reader knows from `archiveNote` that it
writes, from `NOTE_NOT_FOUND` that a note may be missing, and from `presentNote` that it only projects.
`listNotes` with `listRange` and `listOf` is in [API conventions](conventions.md#lists).

## Keep it short and functional

A function is a `const` arrow. One that is a single expression has no braces and no name for what it returns:

```ts
// Not this.
function isSlotHeld(bookings: Booking[], slot: Slot): boolean {
  const held = bookings.some((booking) => booking.slot === slot);
  return held;
}

// This.
const isSlotHeld = (bookings: Booking[], slot: Slot) => bookings.some((booking) => booking.slot === slot);
```

- Derive values (`map`, `filter`, `flatMap`, `Object.groupBy`, `Object.fromEntries`, `toSorted`) instead of changing
  one in a loop. Keep a loop for work that must happen one step after another, such as `await` in order.
- Name a step when the name tells the reader something the call does not: `note`, `page`, `delay`, `response`; never
  `result`, `data`, `value`, `res` or `tmp`, and never only to return it on the next line.
- Refuse where the reason is known, `if (!note) { throw errors.NOTE_NOT_FOUND(); }`, then answer.
- Classes are for what Cloudflare constructs: Durable Objects, Workflows and entrypoints.
- Only a generator is written with `function`: `const pages = async function* () { … }`. What reads `this` is a method,
  and what has overloads is a `const` with a type.
- Do not write a type a schema or a definition already gives. A route infers its input and output, and
  `ScopeName`, `FeatureName` and `ResourceName` from `@arbol-ai/nube` are the names a project defined.

## Write for the runtime you deploy to

Workers run the V8 of current Chrome, and Nube compiles to ES2026, so this syntax reaches production as you wrote it.
Bun has the same functions, so tests run them too. `bun lint` refuses most of the right column:

| Write | Instead of |
| --- | --- |
| `Temporal.Now.instant()`, `Temporal.PlainDate.from(day)` | `new Date()`, `Date.now()` |
| `Object.groupBy(notes, ({ status }) => status)`, `Map.groupBy` | A `reduce` that fills an object |
| `notes.toSorted(byDate)`, `toReversed()`, `with(index, note)` | `[...notes].sort(byDate)`, or changing the list |
| `asked.intersection(granted)`, `union`, `difference` | A `filter` with `has` |
| `rows.values().filter(isOpen).take(10).toArray()` | Building the whole list to keep ten |
| `pages.getOrInsertComputed(key, createPage)` | `has`, then `set`, then `get` |
| `await using lock = await takeLock()` | A `finally` that only closes |
| `AbortSignal.timeout(5000)`, `AbortSignal.any([…])` | An `AbortController` with `setTimeout` |
| `Promise.withResolvers()` | A `resolve` taken out of `new Promise` |
| `bytes.toBase64()`, `Uint8Array.fromBase64(text)` | `btoa(String.fromCharCode(…))` |
| `RegExp.escape(name)` | Escaping by hand |
| `/^[a-z]+$/v` | An expression without a flag, or with `u` |
| `for (const [key, value] of Object.entries(note))` | `for (const key in note)` |
| `#notes` | `private notes` |
| A union, `'open' \| 'done'`, or an object `as const` | `enum` |
| `use(NotesContext)`, and `ref` as a prop | `useContext`, `forwardRef` |
| `new Date(instant.epochMilliseconds)`, for a library that asks for it | A `Date` anywhere else |
| `structuredClone(note)` | `JSON.parse(JSON.stringify(note))` |

A browser is another runtime: Vite rewrites syntax for older ones and adds no function they lack. `Date` is allowed in `app/`
for that reason.

## Let the types find the mistake

- Await a promise, return it or give it to `ctx.waitUntil`. One that nobody waits for is cut off when the response leaves.
- Handle every case of a union in a `switch`, without `default`, so a new case is an error where it is missing.
- Check what comes from outside with a schema. `as unknown as Note` checks nothing, and `JSON.parse(text)`
  answers `any`, which spreads until a schema reads it.
- Correct the code, not the report: never turn off a rule, loosen `tsconfig.json` or skip a test to pass. When a rule is
  wrong for one line, disable it on that line and say why.

## Read in execution order

- Let the route show admission, business decision, effect and result. Keep a query used once
  near its caller. Extract pure decisions from transport, database and provider calls. Pass
  the few values the decision needs. Do not hide I/O in a predicate.
- `bun lint` limits a function to 15 points of cognitive complexity, 3 nested blocks or callbacks and
  4 parameters. Meet a limit by naming a step, never by moving lines somewhere arbitrary or
  disabling the rule.
- Return early on refusal. Avoid nested ternaries,
  flags that select unrelated behavior, catch-all error conversion and chains of adapters.
  A short function is useful when its name saves the reader from opening it.
- Use comments for obligations a type cannot prove. Examples include why a timeout cannot
  be retried, why a lock covers a refresh and why an external field has an odd representation.
- Keep a single validation boundary per source. Avoid serializing, re-parsing and validating
  the same accepted operation at every internal function. Use strict checks for independent
  inputs, queue messages, webhooks, stored data and provider responses.

## Keep the critical path short

1. Sketch the slow path, including authorization, subrequests, database round trips, cold
   module work and response bytes. Measure with safe timings per operation. Report observed
   latency percentiles, CPU, request count and sample context when available. Distinguish
   a smaller bundle from a measured response-time improvement.
2. Check cheap bounds and required permissions before a paid or sensitive read. Reuse an
   admitted parent within the invocation. Keep request data and mutable tenant clients out
   of module globals. Never cache a live revocation decision for speed.
3. Project columns, push filters and aggregates to the store, index the tenant and sort keys,
   and page lists by id with `listRange`. Replace one query per row with a batch. Cap result sizes,
   concurrency, attempts and provider timeouts.
4. Parallelize only independent, authorized calls. Keep dependencies, rate limits, locks
   and ordering explicit. Never hold a transaction over an upstream fetch. Avoid unbounded
   `Promise.all` over a list. Stream large bodies where the contract permits it.
5. Keep browser, provider, CLI and database libraries out of unrelated entrypoints. Import the
   narrow package entry. Reuse static configuration. Inspect the build output when adding a
   large parser or SDK. Defer noncritical work only when losing it is acceptable.

A review should be able to explain the number of remote calls for one item and for one page,
the maximum work per request and which state survives an interrupted response.
