# Direct calls, shared code and errors

## One operation, one query

For a single consumer, start with a direct query in the handler. This is the single-route
alternative to the folder middleware in [typed routes](routes.md). Use one or the other.
It assumes the same `Note` projection, `NoteId`, Drizzle database and error catalog.

```ts
// routes/v1/notes/$noteId/index.get.ts
import { defineHandler } from '@arbol-ai/nube';

import { Scope } from '#auth';
import { Note, NoteId } from '#lib/notes';

export default defineHandler({
  description: 'Read one note in the current organization.',
  permissions: [Scope.NOTES_READ],
  mcp: 'get_note',
  input: { noteId: NoteId.schema },
  output: Note,
  errors: ['NOTE_NOT_FOUND'],
  async handler({ auth, db, errors, input }) {
    const row = await db.query.notes.findFirst({
      where: { organizationId: auth.organizationId, id: input.noteId },
      columns: { id: true, title: true },
    });
    if (!row) {
      throw errors.NOTE_NOT_FOUND();
    }
    const note: Note = { id: row.id, object: 'note', title: row.title };
    return note;
  },
});
```

You can read the tenant, projection, absence policy and result without leaving the route.
A `NoteService.get` that forwards to `NoteRepository.find` that forwards to `findFirst`
adds no decision. Keep the query visible. Do the same with a provider SDK lookup, an R2 read
or a generated API call when the direct call expresses the complete operation.

## When to extract

| New fact | Smallest useful move |
| --- | --- |
| One short decision used by this handler | Keep it inline |
| A long calculation with a business name and no I/O | Use a private pure function in the same file. Pass domain values, return a value |
| Several child routes load the same authorized note | Put the lookup and refusal in `$noteId/_middleware.ts`. Share the typed result via `next` |
| Every admitted operation needs one database | Open it through `context.ts`. Avoid loading every possible parent |
| An operation and queue consumer both decide whether a note can be published | Put `canPublishNote` in `lib/notes/publication.ts`. Both callers still verify their own authority |
| A provider's wire format, cursor or session protocol has independent failure modes | Isolate that protocol in `lib/provider/` even with one caller. Keep vendor fields and exceptions private |
| Two independent packages need the same stable infrastructure contract | Check for a native API, SDK, Nube entry or shared package. Publish a library only with clear ownership, supported runtimes and a version boundary |

A shared query should take `db` and the verified organization explicitly. It should have a
domain name such as `listOverdueNotes` and own the actual predicate and projection. Name the few
fields it reads in its type, as [a function of a resource](project.md#divide-by-resource) does.
Avoid a free-form filter that can remove tenant scope.
Keep two similar queries separate when they enforce different visibility or locking rules.

## Return or throw?

1. **Expected domain outcome.** Declare the code, HTTP status and safe `en` and `es` text
   in `errors.ts`. Add the code to the contract's `errors` and `throw errors.NOTE_NOT_FOUND()`.
   It ends the call from any depth and rolls a database transaction back. Only the declared
   codes and the standard ones are answered: any other exception is `INTERNAL_ERROR`.
2. **Recognized dependency condition.** Catch only the documented condition you can
   translate correctly. A missing provider resource may be a business absence. A failed
   network read cannot establish absence. Catch at the smallest relevant call site.
3. **Unexpected exception.** Let it propagate to the framework. If a narrow catch did
   not recognize the error, use `throw error`. Preserve the original exception internally.
   Never expose its message, raw SQL, stack, headers or provider body to the caller.
4. **Possibly committed effect.** Preserve the receipt and reconcile the outcome. Avoid
   retrying a write from a catch or returning a fabricated success. Keep transaction
   boundaries explicit. A database rollback cannot undo a message that was sent.

For example, a reader of a provider's resource can translate the SDK's documented
not-found error into `null` and rethrow all other exceptions. The operation determines
whether that absence means `FORBIDDEN` or a documented connection failure. Do not add a
generic `safeCall` around each SDK method. See [failure presentation](operations.md) for client behavior.
