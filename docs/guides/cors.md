# Let another origin read the API

Allow a browser application on another origin to read an HTTP operation.
Cross-origin access is off by default. The web app of the same Worker needs none of this.

```ts
// nube.config.ts
import { defineConfig } from '@arbol-ai/nube/config';

export default defineConfig({
  origin: 'https://notes.example.com',
  compatibilityDate: '2026-10-27',
  http: {
    cors: {
      origin: ['https://app.example.com'],
      methods: ['GET', 'POST'],
      headers: ['authorization', 'content-type'],
      exposeHeaders: ['x-request-id', 'retry-after'],
      maxAge: 600,
    },
  },
});
```

Use exact browser origins with a scheme, host and optional port. Omit paths and trailing slashes.
The outer `origin` names the Worker. The inner list names browser clients.

Nube checks the target host and registered operation before answering a preflight. A matching
preflight returns 204 without calling authentication or the handler. A denied origin or header
returns 403 on that preflight. Actual requests still go through admission. The browser can read
success and error responses only for allowed origins. CORS alone cannot prevent a request or
protect a state-changing operation.

The policy covers HTTP operations. Routes outside the API, discovery documents, WebSockets and the MCP transport
keep their own behavior. Wrap a standalone `fetch` handler with the same policy when needed:

```ts
import { cors } from '@arbol-ai/nube/cors';

const allow = cors({ origin: ['https://app.example.com'] });
export default { fetch: allow(() => Response.json({ status: 'ok' })) };
```

Defaults allow GET, HEAD, POST, PUT, PATCH and DELETE with Authorization, Content-Type and
Idempotency-Key. The example shows the default exposed headers and preflight lifetime in seconds.
Set `credentials: true` only with trusted origins. Public access requires both `origin: '*'` and
`allowAnyOrigin: true` and forbids credentials. Responses vary on Origin.
