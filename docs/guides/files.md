# Private files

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
- **`secret` is 32 random characters or more**, from a [secret binding](bindings.md#secrets-and-plain-values). Change it and
  every link made before stops working.
- A browser shows PDF, audio, video and common images. Anything else is downloaded and could not run if it were opened,
  so an HTML or SVG file someone uploaded is no page of your site.
- A player gets the part it asks for (`Range`), and `HEAD` answers the headers alone.
- The bucket needs no public address. Do not turn one on.
