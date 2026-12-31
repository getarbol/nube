# Build a feature API first

Every feature starts as one contract: a file that says what an operation takes, answers, requires and may refuse.
Nube serves that contract to everyone who needs it. Nobody writes a second schema, client or permission check.

| From one route file | You get                                                                       |
| ------------------- | ----------------------------------------------------------------------------- |
| Its path and method | `GET /api/v1/notes/{noteId}`, checked on the way in and out                   |
| `mcp: 'get_note'`   | The tool agents call, with the same input, permissions and errors             |
| `openapi: true`     | Its page in `/api/openapi.json` and `/api/llms.txt`, for other teams and SDKs |
| Nothing more        | `api.notes.get({ noteId })`, typed, with cached queries for the web app       |

## 1. Write the contract

```sh
vp exec nube gen route get '/v1/notes/$noteId' --tool get_note
```

The command writes the route and what it calls: the resource's schemas and a function for the operation, in the folder that
[every resource has in `lib/`](../../.agents/skills/nube/references/project.md#divide-by-resource). The next route of the
resource adds to those two files, and what you wrote there stays as it is. It says where the contract is served:

```text
Wrote lib/notes/schemas.ts: NoteId and Note.
Wrote lib/notes/notes.ts: getNote.
Wrote routes/v1/notes/$noteId.get.ts. Its one contract serves:
  HTTP  GET /api/v1/notes/{noteId}
  MCP   get_note
  App   api.notes.get({ noteId }), from #nube/client
Write its description, input and output first, then getNote.
```

Fill the contract in before the function, in the order a reader asks: what it does, who may call it, what it
takes, what it answers and how it fails.

```ts
// routes/v1/notes/$noteId.get.ts
import { defineHandler } from '@arbol-ai/nube';

import { Scope } from '#auth';
import { getNote } from '#lib/notes/notes';
import { Note, NoteId } from '#lib/notes/schemas';

export default defineHandler({
  description: 'Read one note of the organization.',
  permissions: [Scope.NOTES_READ],
  openapi: true,
  mcp: 'get_note',
  input: { noteId: NoteId.schema },
  output: Note,
  errors: ['NOTE_NOT_FOUND'],
  handler: ({ input, ...context }) => getNote(context, input.noteId),
});
```

The function has the work, and throws its own errors:

```ts
// lib/notes/notes.ts
import type { Context } from '@arbol-ai/nube';

import type { Note, NoteId } from './schemas';

/** A note of the organization. */
export const getNote = async (
  { auth, env, errors }: Context<'NOTE_NOT_FOUND'>,
  noteId: NoteId,
): Promise<Note> => {
  const note = await env.NOTES.get<Note>(`${auth.organizationId}:${noteId}`, 'json');
  if (!note) {
    throw errors.NOTE_NOT_FOUND();
  }
  return note;
};
```

The scope is named in [`auth.ts`](scopes.md), the error in `errors.ts`, and the resource's
[schema and id](ids.md) in `lib/notes/schemas.ts`, which the list, create and update routes share. The path sets the
operation's name. Follow the [API conventions](../../.agents/skills/nube/references/conventions.md) for paths,
pagination and status codes.

A caller who may read notes but not _this_ one is a [question of its own](access.md): add
`access: { action: 'read', resource: 'note', id: 'noteId' }`.

## 2. Check it before writing a screen

```sh
vp exec nube check
vp dev
```

`nube check` refuses a contract nobody could use well, such as a field with no description, and names the file. The type
check refuses a handler that answers a field `output` does not declare or calls a function whose error `errors` does not list. Then
call it with the development token of `.dev.vars`:

```sh
curl -H "authorization: Bearer $DEVELOPMENT_TOKEN" http://localhost:5173/api/v1/notes/note_1
```

## 3. Give it to agents

`mcp: 'get_note'` already did. Reach for a tool of its own only when the task an agent has is not one a route
answers, such as summarizing several records:

```sh
vp exec nube gen tool summarize-notes
```

`mcp/tools/summarize-notes.ts` calls the same functions of `lib/` as the routes do. See
[Serve operations to agents](mcp.md).

## 4. Use it from a page

Create `app/routes/notes/$noteId.tsx`. While `vp dev` runs, the router fills a new empty file in and adds it to its
tree. The page asks the generated client, never `fetch` with a path of its own:

```tsx
import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';

const NotePage = () => {
  const { api } = Route.useRouteContext();
  const { data: note } = useSuspenseQuery(api.notes.get.queryOptions(Route.useParams()));
  return <h1>{note.title}</h1>;
};

export const Route = createFileRoute('/notes/$noteId')({
  loader: ({ context: { api, queryClient }, params }) =>
    queryClient.query({ ...api.notes.get.queryOptions(params), staleTime: 'static' }),
  component: NotePage,
});
```

Change the contract and the page stops compiling where it no longer fits. The [web app guide](web-apps.md) covers
forms, lists and where files go.

## 5. Publish an SDK

`openapi.json` is all a generator needs: standard OpenAPI 3.1, with the operation's name, its schemas, its errors and the
scopes of each credential the service admits, and no extension a generator must know. With
[Cloudflare Forge](https://github.com/cloudflare/forge), each operation is a method, `client.getNote({ noteId })`:

```sh
vp exec nube openapi
npx @cloudflare/forge generate --input openapi.json --target ts --out sdk
```

Forge reads the `date` and `date-time` formats as `Temporal` values, as Nube does; older browsers lack them. Generate again when
`openapi.json` changes, not on every deploy.

### Name operations by resource

An operation is `getNoteVersion` unless the project says `resourceNames: true` in `nube.config.ts`. Then its `operationId` is its place, which a generator that
groups by it reads as `client.notes.versions.get()`:

| Route                                                    | By default           | With `resourceNames`     |
| -------------------------------------------------------- | -------------------- | ------------------------ |
| `GET /v1/notes`                                          | `listNotes`          | `notes.list`             |
| `GET /v1/notes/search`                                   | `getNotesSearch`     | `notes.search`           |
| `GET /v1/notes/{noteId}`                                 | `getNote`            | `notes.get`              |
| `POST /v1/notes/{noteId}/archive`                        | `archiveNote`        | `notes.archive`          |
| `GET /v1/notes/{noteId}/versions/{versionId}`            | `getNoteVersion`     | `notes.versions.get`     |
| `POST /v1/notes/{noteId}/versions/{versionId}/restore`   | `restoreNoteVersion` | `notes.versions.restore` |
| `GET /v1/notes/{noteId}/history`, which answers a `List` | `getNoteHistory`     | `notes.history.list`     |

A route with an `operationId` of its own is a method of its group: `exportNotes` is `notes.export`. A build refuses two routes with one name, and a method
with the name of a resource beside it. The names of schemas, logs, tools and `OperationName` stay as they are.

Turn it on before you publish an SDK. Afterwards it renames every method of it.

A gateway that publishes several services as one API joins their documents: it prefixes each `operationId` with the
service, `laboratory.getResult`, which a generator reads as `client.laboratory.getResult()`, and keeps one `oauth2` and one
`apiKey` scheme with every service's scopes. Every Nube service writes them the same way, so the join needs no rule for
one of them.

## 6. Keep the contract honest

- Commit `openapi.json` with `vp exec nube openapi`, and run it with `--check` in CI, so a change to a published
  route shows in the review.
- Add a field as optional. Rename or remove one in a new version of the path, `/v2/notes`.
- Leave a route that changes its method or its path [answering where it was](#move-a-route).
- A caller that cannot send your token, such as a laboratory's webhook, gets a file outside the version:
  [`routes/hooks/lab-results.post.ts`](webhooks.md).
- Put a rule every caller must meet in the contract or in `lib/`, never in a page or a tool alone.

### Move a route

Callers change later than you do. When a route changes its method or its path, leave a file at its former address that
exports the one it became:

```ts
// routes/v1/notes/search.post.ts, now search.get.ts
export { default } from './search.get';
```

Whoever still calls `POST /api/v1/notes/search` gets the same operation, with the same scope, effect and errors. Its input
is read from where that method carries it, a JSON body here. OpenAPI, `llms.txt` and MCP name only the route it became, so
nobody new starts with the former one.

The operation keeps its own name, `getNotesSearch`, for every rule of yours at the former address too: in `auth.ts`,
`context.ts`, a middleware, `meter.ts` and the `dimensions` of `capture.ts`. Its log lines, spans and capture records name that
address `getNotesSearchByPost`, which says whether anyone calls it still. When nobody does, delete the file.
