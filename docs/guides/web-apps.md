# A single-page web app

A project is a web app when `index.html` is at its root. Its source lives in `app/`, and Vite builds it
as it builds any single-page app. Cloudflare serves the build as static assets without running the
Worker, and the Worker answers the API.

**Nube does no server-side rendering.** The browser renders every page and reads its data from the API, the same
one agents and other services call. So a page costs no Worker time, no component runs twice, and there is no
hydration, server function or server-only module to keep out of the browser. For pages a search engine must read
as HTML, publish a separate static site or use a framework that renders on the server.

Its pages are the files of `app/routes/`, routed by TanStack Router. Nube runs TanStack Router's Vite
plugin, which writes `app/routeTree.gen.ts` and splits each route's code, and React's after it. A project
configures neither, and a build with `index.html` and no `app/routes/__root.tsx` is refused.

```ts
// nube.config.ts
import { defineConfig } from '@arbol-ai/nube/config';

export default defineConfig({
  origin: 'https://notebook.example.com',
  compatibilityDate: '2026-10-27',
  tokens: { issuer: 'https://auth.example.com' },
});
```

The starter includes `index.html`, `app/main.tsx`, the routes under `app/routes/`, `public/_headers` and
`public/favicon.svg`, which is also the service's icon. `app/main.tsx` creates the typed client, the query
cache and the router once:

```tsx
// app/main.tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createRouter, RouterProvider } from '@tanstack/react-router';
import { createRoot } from 'react-dom/client';

import { createClient } from '#nube/client';

import { routeTree } from './routeTree.gen';

const queryClient = new QueryClient();
const api = createClient({ queryClient, getAccessToken });
const router = createRouter({ routeTree, context: { api, queryClient }, defaultPreload: 'intent' });

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

const root = document.querySelector('#root');
if (!root) {
  throw new TypeError('index.html needs a #root element.');
}
createRoot(root).render(
  <QueryClientProvider client={queryClient}>
    <RouterProvider router={router} />
  </QueryClientProvider>
);
```

`index.html` holds `<div id="root"></div>` and the module entry `/app/main.tsx`. Keep domain components
under `app/features/`.

Generate a public SDK from the opt-in OpenAPI document. The browser client is for the
project's own app and includes every HTTP route, even when omitted from OpenAPI. Keep that
client private. Every route still enforces its permissions on the Worker.

`nube prepare` generates the client at `.nube/client.ts`, imported as `#nube/client`:
`createClient(options)`, the type `Api`, and `Input` and `Output`, the types of one operation by its name. The root route declares what every loader and component
reads, in the app's own code:

```tsx
// app/routes/__root.tsx
import type { QueryClient } from '@tanstack/react-query';
import { createRootRouteWithContext, Outlet } from '@tanstack/react-router';

import type { Api } from '#nube/client';

export interface AppContext {
  api: Api;
  queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<AppContext>()({ component: Outlet });
```

## Sign people in

`getAccessToken` is where the app plugs in your identity provider. The client calls it before every
call and sends what it answers as the bearer token. The starter returns the development token, so
the app works under `vp dev` before any provider is configured:

```tsx
const getAccessToken = (): Promise<string> => {
  const token: unknown = import.meta.env.VITE_DEVELOPMENT_TOKEN;
  return Promise.resolve(typeof token === 'string' ? token : '');
};
```

`nube init` writes one random token to `.dev.vars` as `DEVELOPMENT_TOKEN`, for the Worker, and to
`.env.development.local` as `VITE_DEVELOPMENT_TOKEN`, for the app. Git ignores both files. Vite loads
`.env.development.local` under `vp dev` alone, and the Worker admits the token only on localhost, so no
build carries it.

To sign real people in, replace the function with the access token your identity provider's browser
SDK returns for the person signed in. Ask the provider for a token whose audience is the API at the
origin the app is served from, `${location.origin}/api`, so a Preview asks for its own URL, and whose issuer is the `tokens.issuer` of `nube.config.ts`; see
[Authentication and scopes](authentication-and-scopes.md). The session, the sign-in screen and the
redirect belong to that SDK. Never give a browser a client secret or an API key.

### When the API refuses the token

A token expires, or somebody revokes it, while the page is open. The client asks for another and sends the call again, so
no page handles it:

- It calls `getAccessToken({ forceRefresh: false })` for each call. `null` says that nobody is signed in: the call fails with
  `UNAUTHORIZED` and nothing is sent.
- After the API answers `UNAUTHORIZED`, it calls `getAccessToken({ forceRefresh: true })`: one question for every call refused
  meanwhile. Each of them is sent once more with the new token, a write too, since Nube refuses a token before the operation
  runs.
- With `null`, the same token or a second refusal, the call fails as the API refused it. A `FORBIDDEN` and an error of your
  own, whatever its status, are never sent again.

## Preload on intent

```tsx
import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';

const NotePage = () => {
  const { api } = Route.useRouteContext();
  const { data } = useSuspenseQuery(api.notes.get.queryOptions(Route.useParams()));
  return <h1>{data.title}</h1>;
};

export const Route = createFileRoute('/notes/$noteId')({
  loader: ({ context: { api, queryClient }, params }) =>
    queryClient.ensureQueryData(api.notes.get.queryOptions(params)),
  component: NotePage,
});
```

A link preloads on intent. The page and loader share a generated key. The operation's `permissions`
protect the data for every caller, in the browser and outside it. To hide a control the person cannot
use, compare the method's `permissions` and `scopeMatch`, such as `api.notes.update.permissions`, with
the scopes your identity provider reports. The server still decides.

## Generated API

- Type a component's props from the contract, never by hand: `Output<'listNotes'>['data'][number]` is one note of the
  list, and `Input<'createNote'>` is what the operation takes.
- Call `api.notes.get({ noteId })` directly, or pass its `queryOptions` to Query. Until the page knows what to ask, such
  as in a closed dialog, pass Query's own `skipToken`: `api.notes.get.queryOptions(noteId ? { noteId } : skipToken)`.
- A direct call has a 30-second deadline. For a slow operation pass a per-call budget, for
  example `api.notes.get({ noteId }, { timeoutMs: 60_000, signal })`. Aborting the signal still
  cancels the wait early. A timeout leaves a write's outcome uncertain. Check it before retrying.
- A paginated list has `infiniteQueryOptions`. Use `ensureInfiniteQueryData` in the loader
  and `useSuspenseInfiniteQuery` in the component. The starter's greetings page flattens
  `data.pages` and asks for the next page with `fetchNextPage`.
- Pass `api.notes.update.mutationOptions()` to `useMutation`. On success it invalidates the
  notes group and any additional groups the route names in `invalidates`. Use
  `queryClient.invalidateQueries({ queryKey: api.notes.queryKey })` for external changes.
- Use `api.notes.update.input` for form rules: the starter's search field takes its `maxLength` from
  the operation. Query errors include the declared error codes and decoded field corrections, and
  `messages` from `#nube/errors` holds each code's message by language.
  See [failures](../../.agents/skills/nube/references/operations.md).
- `createClient` takes `getAccessToken` and optionally `origin` (the page's own by default),
  `queryClient`, `fetch`, `signal`, `beforeRequest`, `afterResponse` and `maxResponseBytes`. The two hooks run for each
  request, so twice when a call is sent again with a new token.
- For a form that keeps its draft on refusal, `submit` and `whenAccepted` in
  `@arbol-ai/nube/client` update the cache only on acceptance. `scope: oneAtATime('note', noteId)` queues the
  writes of one record, and `formIssues` places field corrections.

The client carries the public contract as build metadata and a type-only reference to the Worker, so
calls need no OpenAPI download. It calls every HTTP route,
published in OpenAPI or not.

## Where each file goes

| Put it in       | It is for                                                                            | The build makes it                                                 |
| --------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| `app/routes/`   | Pages. Their loaders start with the app, so data and code arrive together            | A lazy file per page, `/assets/notes-<hash>.js`                    |
| `app/features/` | The components and hooks of one domain                                               | Part of the page that imports it                                   |
| `app/assets/`   | Images, fonts and styles the code imports                                            | `/assets/<name>-<hash>`, or inlined when it is an image under 4 kB |
| `public/`       | Files whose address must not change: `favicon.svg`, `robots.txt`, `_headers`         | The same path at the root                                          |
| `routes/`       | The API, below `v1/`, and what the Worker answers itself, such as a sign-in callback | Not an asset: the Worker's code                                    |

Import a file rather than write its path, so a missing one fails the build:

```tsx
import logo from '../assets/logo.svg';

<img src={logo} alt="Notebook" />;
```

The build minifies the browser's code and the Worker's. Beyond Vite's defaults, Nube:

- loads each page when it is needed, and before that when a person points at its link (`defaultPreload: 'intent'`).
  A component is split from its page's loader. Import a page's stylesheet from its component so it is split too;
- puts what the first page runs in three files, however large the app is: `framework-<hash>.js` holds React and
  TanStack, `packages-<hash>.js` the other packages and `app-<hash>.js` your own code. An edit of the app leaves
  the first two as they were, so nobody downloads them again. What a single page uses stays with that page;
- inlines images alone. A small font inlined as `data:` would be refused by the starter's content security policy.

To load a heavy component later than its page, such as an editor or a chart, use React's
`lazy(() => import('../features/editor'))`. `vite.build` in `nube.config.ts` replaces any of these.

## What Cloudflare serves

Cloudflare answers a request for a build file with that file, and any other address with the app's
`index.html`, which the app's router answers (`assets.notFoundHandling: 'single-page-application'`).
Only the paths the Worker owns reach it first, listed in `assets.runWorkerFirst`:

- the API's base path and everything below it, `/api` and `/api/*` by default;
- the health path, `/health` by default;
- `/.well-known` and everything below it;
- `/mcp` and everything below it, when the project serves MCP;
- `/oauth/client.json`, when the Worker publishes the app's OAuth client document;
- each route outside a version, such as `routes/hooks/payments.post.ts`, and everything below the fixed part of one with a
  parameter, `/webhooks/*` for `routes/webhooks/$provider.post.ts`.

Cloudflare accepts at most 100 patterns. A project that needs more fails the build with a message
that says to move those routes below one path or to set `assets.runWorkerFirst`.

The app answers at the root, so the API must stay below a base path: a web app with `http.basePath` set
to `''` or `'/'` is refused.

`assets` in `nube.config.ts` is merged over these defaults, as Cloudflare names its settings. A key you
state replaces the default whole, so a `runWorkerFirst` of your own lists the Worker's paths too:

```ts
// nube.config.ts
assets: {
  runWorkerFirst: [
    '/api',
    '/api/*',
    '/health',
    '/.well-known',
    '/.well-known/*',
    '/mcp',
    '/mcp/*',
    '/oauth/client.json',
    '/reports/*',
  ],
},
```

## Response headers

The Worker sets no header on the app's files. Cloudflare applies `public/_headers` to asset responses,
and only to them; the API's responses keep the headers the Worker sets. The starter ships one:

```text
/*
  Content-Security-Policy: default-src 'self'; base-uri 'self'; connect-src 'self'; …
  Strict-Transport-Security: max-age=31536000
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
```

`/*` carries the security headers of every asset response. A script written in `index.html`, such as the one that sets the
color scheme before the page is painted, runs under `script-src 'self'`: the build adds its hash to that policy. The build
also adds one rule for each file under `/assets/`,
named by its content's hash, so a browser keeps it for a year. `index.html` and `public/` are asked about on every
visit and answered `304` when they have not changed.

Never write that rule as `/assets/*`. A page left open during a deployment asks for a file the new version does not
have, and Cloudflare answers `index.html` in its place. With the wildcard the browser would keep that HTML under the
file's name for a year, and the app would stay broken after a rollback. The router reloads such a page once, which
brings the new version. Cloudflare reads 100 rules: in a larger app the files of the first page get one, then those most
pages share, and the rest are asked about again, as is a file whose name you configure without a hash. Cloudflare joins
the values of every rule that matches a file, so when your `_headers` sets `Cache-Control` for `/assets/`, or for `/*`,
the build adds none.

Keep these files in static assets. Workers KV and R2 add a read to every request and a purge to every deployment, where
Cloudflare already keeps the assets near each visitor, compresses them and serves them without running the Worker.

Add your identity provider's origin to
`connect-src` when the app signs people in, and any other origin the app calls.
