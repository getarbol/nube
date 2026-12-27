# Files

A route takes a file as its request body and answers one as its response. A link lets one person read a private file of an R2
bucket for a while, without a token.

## Take a file

With `http.body: 'bytes'`, the whole body is the file. Its other fields travel in the query, or in the header `http.headers`
names for each:

```ts
// routes/v1/notes/$noteId/files/index.post.ts → POST /v1/notes/{noteId}/files
export default defineHandler({
  description: 'Add a file to a note.',
  input: {
    noteId: NoteId.schema,
    contentType: t.Enum(['application/pdf', 'image/png', 'image/jpeg'], { description: 'What the file is.' }),
  },
  output: NoteFile,
  errors: ['NOTE_NOT_FOUND'],
  maxBodyBytes: 10 * 1024 * 1024,
  http: { body: 'bytes', headers: { contentType: 'content-type' } },
  handler: async ({ auth, body, env, errors, input }) => {
    if (!(await findNote(auth.organizationId, input.noteId))) {
      throw errors.NOTE_NOT_FOUND();
    }
    const bytes = await body.read();
    const key = `${auth.organizationId}/${NoteFileId.create()}`;
    await env.ATTACHMENTS.put(key, bytes, { httpMetadata: { contentType: input.contentType } });
    return await addFile(auth.organizationId, input.noteId, key);
  },
});
```

```ts
// In the web app: `file` is a Blob, such as the one an <input type="file" accept="application/pdf"> gives.
await api.notes.createFile({ noteId, contentType: 'application/pdf' }, { body: file });
```

It is the one write without `mutationOptions`, because the file is an option of the call. With TanStack Query, say in its `meta` what
it changes, which is [asked again](web-apps.md#refresh-after-a-write):

```tsx
const upload = useMutation({
  mutationFn: (body: File) => api.notes.createFile({ noteId, contentType: 'application/pdf' }, { body }),
  meta: { invalidates: [api.notes.queryKey] },
});
```

- **List the types the route takes** with `t.Enum`. Another answers `INVALID_INPUT`, and the OpenAPI document gives them as the
  media types of the body. Take `t.String()` for one that has parameters, such as `audio/webm;codecs=opus`.
- **Nothing is read before `body.read()`**: check first that the caller may touch the note. It reads up to `maxBodyBytes`, 32 KiB
  unless the route or `nube.config.ts` says otherwise and 16 MiB at most, and a longer file answers `REQUEST_TOO_LARGE`.
- **A query string reaches logs and histories.** A name that may say something of a person travels in a header,
  `headers: { filename: 'x-file-name' }`, as `encodeURIComponent` writes it: a header takes no other letters.
- A larger file goes from the browser to R2, at a
  [presigned URL](https://developers.cloudflare.com/r2/api/s3/presigned-urls/) a route answers.

## Answer a file

`output: Attachment` answers a file instead of JSON:

```ts
// routes/v1/notes/$noteId/export.get.ts → GET /v1/notes/{noteId}/export
import { Attachment, defineHandler } from '@arbol-ai/nube';

export default defineHandler({
  description: 'Export a note as text.',
  input: { noteId: NoteId.schema },
  output: Attachment,
  errors: ['EXPORT_NOT_READY'],
  handler: async ({ auth, env, errors, input }) => {
    const file = await env.EXPORTS.get(`${auth.organizationId}/${input.noteId}.txt`);
    if (!file) {
      throw errors.EXPORT_NOT_READY();
    }
    return { body: file.body, byteLength: file.size, contentType: 'text/plain', filename: 'note.txt' };
  },
});
```

The body is bytes or a stream of exactly `byteLength`, within the route's `maxOutputBytes`. The browser downloads it and runs
nothing in it, and no cache keeps it. The typed client answers the `Response`: `await response.blob()`.

## Link to a private file

A file of an R2 bucket is private: nobody reads it without the Worker. `privateFiles`, from `@arbol-ai/nube/files`, lets one
person read one file for a while. It signs a link, and answers it.

```ts
// lib/files.ts
import { privateFiles } from '@arbol-ai/nube/files';

export const files = privateFiles({
  buckets: (env) => ({ attachments: env.ATTACHMENTS }),
  secret: (env) => env.FILES_SECRET,
  url: (env) => `${env.ORIGIN}/files`,
});
```

```ts
// routes/files.get.ts → GET /files?token=…
import { files } from '#lib/files';

export default files.serve;
```

An operation checks who asks and answers the link, `SignedUrl` in its contract:

```ts
handler: async ({ auth, env, input, errors }) => {
  const attachment = await findAttachment(auth.organizationId, input.attachmentId);
  if (!attachment) {
    throw errors.ATTACHMENT_NOT_FOUND();
  }
  return await files.link(env, { bucket: 'attachments', key: attachment.key }, { expiresIn: 60 });
},
```

- **The link is the credential.** Whoever holds it reads the file until it expires: 5 minutes unless `expiresIn` says
  otherwise. Make one when it is asked for, never store it, and never put one in a log.
- **`secret` is 32 random characters or more**, from a [secret binding](bindings.md#secrets). Change it and
  every link made before stops working.
- A browser shows PDF, audio, video and common images. Anything else is downloaded and could not run if it were opened,
  so an HTML or SVG file someone uploaded is no page of your site.
- A browser keeps the file for a minute, and no cache shared with others keeps it, whatever `Cache-Control` was stored with it.
  One that asks again while the link works and has the current file gets a `304`.
- A player gets the part it asks for (`Range`), and `416` past the end of the file. A download that goes on (`If-Range`) gets the
  whole file when it has changed. `HEAD` answers the headers alone.
- A file stored compressed, with its `contentEncoding`, is sent as it is.
- The bucket needs no public address. Do not turn one on.
