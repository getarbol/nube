# Keep a customer's credential

Your customers give you credentials to use for them: the API key of their CRM, the client secret of their MCP server, the
login of a portal. `encrypt` and `decrypt`, from `@arbol-ai/nube/encryption`, keep them in your own database, where a copy of
it says nothing without your key.

```ts
// lib/connections.ts
import { decrypt, encrypt } from '@arbol-ai/nube/encryption';

/** Keeps the token an organization gave for its CRM. */
export const connect = async ({ auth, db, env }: Context, token: string) => {
  const owner = auth.organizationId;
  await db.insert(connections).values({
    organizationId: owner,
    token: await encrypt(token, { key: env.CREDENTIALS_KEY, owner }),
  });
};

/** That token, for the request that needs it. */
export const readToken = async (env: Env, { organizationId: owner, token }: Connection) =>
  await decrypt(token, { key: env.CREDENTIALS_KEY, owner });
```

A `text` column holds it: a credential of 40 characters takes 210. It is a JWE
([RFC 7516](https://www.rfc-editor.org/rfc/rfc7516)) with AES-256-GCM, written by [`jose`](https://github.com/panva/jose), and
nothing else is stored: no table of its own, no service to ask.

- **`key`** is 32 random characters or more, from a [secret](bindings.md#secrets): `openssl rand -base64 32` writes one. A
  Secrets Store binding works as it is. Keep it apart from the database and from its backups, and give each environment its
  own.
- **`owner`** is whose credential it is: the organization's id. It opens for no other, so a row copied to another
  organization does not work there. Encrypt it again if its owner changes.
- **To change the key**, name the new one in `key` and the one it replaces in `formerKeys`. What was encrypted before still
  opens. Encrypt each row again and take the former key out.
- **When it does not open**, `decrypt` throws, and the call answers `INTERNAL_ERROR`. The key changed, or somebody changed the
  row: neither is a customer without a credential.

Decrypt right before the request that uses it, and leave it out of every answer, log and message of a queue. A field that
receives one says so in its schema, `t.String({ secret: true })`, and [capture](capture.md) never sees it.

What you only compare and never use needs no key. Keep the hash of an API key you issue, as
[`apiKey`](authentication-and-scopes.md#look-up-only-your-own-keys-and-cache-them) does, and leave your users' passwords to
your identity provider.
