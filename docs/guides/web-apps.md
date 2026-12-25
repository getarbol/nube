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

The starter includes `index.html`, `app/main.tsx`, `app/auth.tsx`, the routes under `app/routes/`, `public/_headers` and
`public/favicon.svg`, which is also the service's icon. `app/main.tsx` makes the typed client, the query cache and the
router for the person signed in:

```tsx
// app/main.tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createRouter, RouterProvider } from '@tanstack/react-router';
import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';

import { createClient } from '#nube/client';

import { Authenticated, getAccessToken } from './auth';
import { routeTree } from './routeTree.gen';

/** What one person in one organization uses. It is made inside `Authenticated`, so nobody finds what another read. */
const createApp = () => {
  const queryClient = new QueryClient();
  const api = createClient({ queryClient, getAccessToken });
  const router = createRouter({ routeTree, context: { api, queryClient }, defaultPreload: 'intent' });
  return { queryClient, router };
};

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createApp>['router'];
  }
}

const App = () => {
  const [{ queryClient, router }] = useState(createApp);
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
};

// A browser keeps the page it leaves, for Back. It keeps this one hidden, and starts it again for whoever is signed in by then.
window.addEventListener('pagehide', ({ persisted }) => {
  if (persisted) {
    document.documentElement.style.display = 'none';
  }
});
window.addEventListener('pageshow', ({ persisted }) => {
  if (persisted) {
    location.reload();
  }
});

const root = document.querySelector('#root');
if (!root) {
  throw new TypeError('index.html needs a #root element.');
}
createRoot(root).render(
  <StrictMode>
    <Authenticated>
      <App />
    </Authenticated>
  </StrictMode>
);
```

`createApp` runs inside `Authenticated`, so each person in each organization has a cache of their own. Never make the cache,
the client or the router at the top of a module, and never keep there what a person read.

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

`app/auth.tsx` is the only file of the app that knows who signs people in. It exports the same three names for every
identity provider, so a project changes provider there and no page notices:

| Name             | What it is                                                                                                                           |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `Authenticated`  | Shows the app to a person who can call the API, and signs anyone else in. For another person or organization it starts the app again |
| `getAccessToken` | The access token of one call, or `null` when nobody is signed in. It never leaves the page: a preload calls it too                   |
| `useSession`     | `userId`, `organizationId` and `signOut`, for what is inside `Authenticated`                                                         |

The starter's has no provider. Under `vp dev` everybody is the local developer, so the app works before you choose one, and a
built app says that nobody can sign in yet:

```tsx
// app/auth.tsx
import type { ReactNode } from 'react';

/** The token `nube init` wrote to `.env.development.local`, which Git ignores. No build carries it. */
const developer: unknown = import.meta.env.DEV && import.meta.env.VITE_DEVELOPMENT_TOKEN;

/** The access token of one call, or null when nobody is signed in. */
export const getAccessToken = (): Promise<string | null> =>
  Promise.resolve(typeof developer === 'string' ? developer : null);

/** Who is signed in and how they leave, for what is inside `Authenticated`. */
export const useSession = (): {
  userId: string;
  organizationId: string | null;
  signOut: () => Promise<void>;
} => ({ userId: 'local-developer', organizationId: 'local-development', signOut: async () => {} });

/** Shows the app to a person who can call the API, and signs anyone else in. */
export const Authenticated = ({ children }: { children: ReactNode }) =>
  typeof developer === 'string' ? (
    children
  ) : (
    <p>Nobody can sign in yet: app/auth.tsx has no identity provider.</p>
  );
```

`nube init` writes one random token to `.dev.vars` as `DEVELOPMENT_TOKEN`, for the Worker, and to
`.env.development.local` as `VITE_DEVELOPMENT_TOKEN`, for the app. Git ignores both files, no build carries the token, and
the Worker admits it only on localhost under `vp dev`.

To sign real people in, replace the file with the one in [your provider's guide](identity-providers.md), such as
[Auth0's](auth0.md#sign-people-in-to-the-web-app), and add the provider's origin to the
[response headers](#response-headers). With another provider, write the three names over its browser SDK, which owns the
session, the sign-in screen and the redirect:

- Ask for an access token whose audience is the API at the origin the app is served from, `${location.origin}/api`, so a
  Preview asks for its own URL, and whose issuer is the `tokens.issuer` of `nube.config.ts`. See
  [Authentication and scopes](authentication-and-scopes.md).
- Start and end the sign-in in the module, not in a component: the code a provider comes back with is good once, and React
  renders a component twice under `vp dev`.
- Show a page with a button when a sign-in fails. A page that tries again by itself never stops.
- Compare whose token the SDK answers with whom the app started for, and reload the page when it is somebody else's: another
  tab can sign another person in.
- Never give a browser a client secret or an API key.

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

Once the session itself has ended, each call fails with `UNAUTHORIZED` and the page stays, with whatever the person was
writing. A reload signs them in and comes back to the same page: offer it where the app shows that error.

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

When the app signs people in, add your identity provider's origin to `connect-src`, and to `frame-src` when its SDK renews
the session in a hidden frame. Your provider's guide has the line. Any other origin the app calls goes in `connect-src` too.
