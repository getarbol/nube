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
`public/favicon.svg`, which is also the service's icon. `index.html` opens the connection the API's calls use while the scripts load, with
`<link vite-ignore rel="preconnect" href="/" crossorigin />`. `app/main.tsx` makes the typed client, the query cache and the
router for the person signed in:

```tsx
// app/main.tsx
import { refreshAfterWrite, reloadIfReplaced } from '@arbol-ai/nube/client';
import { MutationCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createRouter, RouterProvider } from '@tanstack/react-router';
import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';

import { createClient } from '#nube/client';

import { Authenticated, getAccessToken } from './auth';
import { PageError } from './page-error';
import { routeTree } from './routeTree.gen';

/**
 * What one person in one organization uses. It is made inside `Authenticated`, so nobody finds what another
 * read.
 */
const createApp = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: 30_000 } },
    mutationCache: new MutationCache({ onSettled: refreshAfterWrite }),
  });
  const api = createClient({ getAccessToken });
  const router = createRouter({
    routeTree,
    context: { api, queryClient },
    defaultPreload: 'intent',
    defaultPreloadStaleTime: 0,
    defaultErrorComponent: PageError,
    defaultOnCatch: reloadIfReplaced,
  });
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

const root = document.querySelector('#root');
if (!root) {
  throw new TypeError('index.html needs a #root element.');
}
createRoot(root).render(
  <StrictMode>
    <Authenticated>
      <App />
    </Authenticated>
  </StrictMode>,
);
```

`createApp` runs inside `Authenticated`, so each person in each organization has a cache of their own. Never make the cache,
the client or the router at the top of a module, and never keep there what a person read.

`index.html` holds `<div id="root"></div>` and the module entry `/app/main.tsx`. Keep domain components
under `app/features/`.

- `staleTime` is how long a page uses an answer without asking again. With none, a page asks for its data in the loader and once
  more when it is shown. After 30 seconds it shows what it has and asks again.
- `refreshAfterWrite` asks again for what a write changes. Without it a page shows what was there before: see
  [Refresh after a write](#refresh-after-a-write).
- `reloadIfReplaced` is for [a page left open during a deployment](#a-page-left-open-during-a-deployment).
- `PageError` stands in the place of a page that failed, and offers to sign in or out when the API refuses the session. The rest stays in view:

```tsx
// app/page-error.tsx
export const PageError = ({ error }: ErrorComponentProps) => {
  const router = useRouter();
  const { reset } = useQueryErrorResetBoundary();
  const { signOut } = useSession();
  // Their session ended, so asking again fails again. A reload signs them in and comes back to this page. When the API refuses
  // a session that has not ended, only another one helps.
  if (error instanceof ClientError && error.code === 'UNAUTHORIZED') {
    return (
      <div role="alert">
        <p>Sign in again to open this page.</p>
        <button type="button" onClick={() => location.reload()}>
          Sign in
        </button>
        <button type="button" onClick={signOut}>
          Sign out
        </button>
      </div>
    );
  }
  /** Asks again for what failed: the queries of the page's components, and its loader. */
  const tryAgain = () => {
    reset();
    return router.invalidate();
  };
  return (
    <div role="alert">
      <p>This page could not be opened.</p>
      {import.meta.env.DEV ? <pre>{String(error)}</pre> : null}
      <button type="button" onClick={tryAgain}>
        Try again
      </button>
    </div>
  );
};
```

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
import { defineSession } from '@arbol-ai/nube/react';

export const { Authenticated, getAccessToken, useSession } = defineSession({
  // The token `nube init` wrote to `.env.development.local`, which Git ignores. No build carries it.
  developmentToken: import.meta.env.DEV && import.meta.env.VITE_DEVELOPMENT_TOKEN,
});
```

`nube init` writes one random token to `.dev.vars` as `DEVELOPMENT_TOKEN`, for the Worker, and to
`.env.development.local` as `VITE_DEVELOPMENT_TOKEN`, for the app. Git ignores both files, no build carries the token, and
the Worker admits it only on localhost under `vp dev`.

To sign real people in, call your provider's entry there instead, with its settings:
[`auth0Session`](auth0.md#sign-people-in-to-the-web-app), [`clerkSession`](clerk.md#sign-people-in-to-the-web-app) or
[`workosSession`](workos.md#sign-people-in-to-the-web-app). Add the provider's origin to the
[response headers](#response-headers) too. The file stays that short, because what comes next is the same for every provider and
Nube does it:

- **The app is for one person in one organization, in every tab.** A sign-out in one tab hides the others at once, and when
  somebody else signs in, or the organization changes, each starts again for them, before a call carries their token.
- **A sign-in that failed waits for the person.** They see a page with a button, and the browser's console holds what the
  provider answered. A page that tried again by itself would never stop.
- **Back shows the page as the person left it**, with what they were writing. A browser keeps the page they leave for another
  site: it comes back hidden, and is shown once the provider answers a new token for the same person. For anybody else, without
  a network or after five seconds, the app starts again.

| Option             | What it is                                                                                                |
| ------------------ | --------------------------------------------------------------------------------------------------------- |
| `developmentToken` | The token of the local developer. Keep `import.meta.env.DEV &&` before it, which leaves it out of a build |
| `failed`           | Your own page for a sign-in that failed. It receives `signIn`, which tries again                          |
| `loading`          | What a person sees until the app can be shown: nothing, unless you say otherwise                          |
| `provider`         | How to sign people in with a provider that has no entry                                                   |

### Another provider

For a provider without an entry, `provider` is a function that makes one object over the provider's own browser SDK, which owns
the session, the sign-in screen and the redirect. The object is a `SessionProvider` of `@arbol-ai/nube/react`, as
[Auth0's](../../packages/nube/src/auth0/react.ts) is:

| Function   | What it does                                                                                                                                                                                    |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `start`    | Called once, before the others. Ends the sign-in the browser comes back from, and answers the `page` that `signIn` received, or `undefined` when it comes back from none. Throws when it failed |
| `getToken` | Answers `{ token, userId, organizationId }`, with a new token for `forceRefresh`. `null` when only the person can go on, at the provider's page. Throws when the provider does not answer       |
| `signIn`   | Leaves for the provider's page, to come back to `page`                                                                                                                                          |
| `signOut`  | Ends the session here and at the provider, and comes back to the app                                                                                                                            |

- Ask for an access token whose audience is the API at the origin the app is served from, `${location.origin}/api`, so a
  Preview asks for its own URL, and whose issuer is the `tokens.issuer` of `nube.config.ts`. See
  [Authentication and scopes](authentication-and-scopes.md).
- Read whose a token is once it has arrived, from what the SDK says of the person. The access token is the API's to read,
  [never the app's](https://www.rfc-editor.org/rfc/rfc9068.html#section-6).
- Carry the page in whatever the SDK gives back, such as its `state` or the address it returns to, and answer it as `signIn` received
  it, from its first `/`. Anything else, such as an address of another site, is never followed: the app then opens at its first page.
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
writing. A reload signs them in and comes back to the same page. The starter's `PageError` offers it for a page that could not be
opened; offer it too where the app shows that a write failed. When the API refuses a session that has not ended, such as one of an
organization it does not admit, a reload comes back to the same message: `PageError` also offers `signOut`, to use another account.

### Take people back to where they were

A sign-in leaves the page a person was on, and the address of that page comes back with them. Follow it through `localPath`:

```tsx
import { localPath } from '@arbol-ai/nube/client';

router.history.push(localPath(returnTo));
```

It answers an address of this site, such as `/notes/7?tab=files`, as it is, and `/` for anything else, a whole address with its
`https://` among them: keep `location.pathname + location.search`. Use it for any address your code did not write.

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
    queryClient.query({ ...api.notes.get.queryOptions(params), staleTime: 'static' }),
  component: NotePage,
});
```

A link preloads on intent. With `defaultPreloadStaleTime: 0` the router runs the loader at each visit, so the query cache alone says
what is old. The page and loader share a generated key. With `staleTime: 'static'` the loader takes what the cache
has, however old, so a page that was read opens at once, and its component asks again when that is old. The operation's
`permissions` protect the data for every caller, in the browser and outside it.

### Lists

A paginated list and a search have two more options. Both give the items in one list:

```tsx
// Page by page, with a button that asks for more.
const {
  data: notes,
  fetchNextPage,
  hasNextPage,
} = useSuspenseInfiniteQuery(api.notes.list.infiniteQueryOptions({ limit: 50 }));

// The whole of a short one, such as the options of a filter.
const { data: folders } = useSuspenseQuery(api.folders.list.allQueryOptions({}));
```

- `allQueryOptions` asks for pages as large as the route gives. A list of more than 20 fails with a `RangeError` that names it, and never answers a part.
- To read more after a click, such as an export, say how many: `queryClient.infiniteQuery({ ...options, pages: 200, gcTime: 0 })`. It
  stops at the last page, and with `gcTime: 0` the cache keeps nothing that no screen shows.
- The cache keeps the pages. What a page says beside its items is read with a `select` of your own, and asks for nothing more:
  `useInfiniteQuery({ ...options, select: ({ pages }) => pages[0]?.totalCount })`.

### Related objects

The type of an answer follows its [`expand`](schemas-and-validation.md#related-objects), so no page asks whether it got an id or an object:

```tsx
const { data: note } = useSuspenseQuery(api.notes.get.queryOptions({ noteId, expand: ['author'] }));
note.author.fullName; // Without `expand`, `note.author` is the id.

// Only who may read authors asks for them. Then it is either, and the page looks.
const mayReadAuthors = can(me.permissions, api.authors.list);
api.notes.get.queryOptions({ noteId, expand: [mayReadAuthors && 'author'] });
```

A `false` is left out of the call and of the key. A list of paths made elsewhere, `const paths: 'author'[]`, also gives either.

### Hide what a person cannot do

`can` says whether the scopes a person holds admit them to a method of the client. Answer those scopes from a route, which
reads them as every other one does:

```ts
// routes/v1/me/index.get.ts
import { defineHandler, t } from '@arbol-ai/nube';

export default defineHandler({
  description: 'Say what the person signed in may do.',
  permissions: false,
  output: t.Object({
    permissions: t.Array(t.String(), { description: 'The scopes they hold.' }),
  }),
  handler: ({ auth }) => ({ permissions: [...auth.permissions] }),
});
```

```tsx
import { can } from '@arbol-ai/nube/client';

const { data: me } = useSuspenseQuery(api.me.get.queryOptions({}));

return can(me.permissions, api.notes.update) && <EditButton />;
```

It reads wildcards and `scopeMatch` as the API does, and no screen names a scope or a role: when a route asks for
another scope, its button follows. The API still decides, and what [`access`](access.md) says of one note can refuse a call that
`can` admits.

## Refresh after a write

A write says what it changes, and the query cache asks for it again. The page writes only what is its own:

```tsx
const save = useMutation({
  ...api.notes.update.mutationOptions(),
  onSuccess: () => toast('Saved'),
});
```

`mutationOptions()` names in its `meta` the group of the route and those of its [`invalidates`](../reference/operations.md), and
`refreshAfterWrite`, in the `MutationCache` of `app/main.tsx`, invalidates them:

- It runs after the page's own `onSuccess`, which cannot take its place. A page can leave a note it deleted before anything asks for it again.
- The write is pending until what the screen shows has arrived. After a failure the page sees the error at once, and the reads are asked again behind it, since
  a write that timed out may have arrived.
- A write of several calls has a `mutationFn` of its own and the same `meta`: `meta: { invalidates: [api.notes.queryKey, api.folders.queryKey] }`. A page that adds
  to the `meta` of `mutationOptions()` spreads it.
- For a change that comes from outside the page, call `queryClient.invalidateQueries({ queryKey: api.notes.queryKey })`.

## Generated API

- Type a component's props from the contract, never by hand: `Output<'listNotes'>['data'][number]` is one note of the
  list, and `Input<'createNote'>` is what the operation takes.
- Call `api.notes.get({ noteId })` directly, or pass its `queryOptions` to Query. Until the page knows what to ask, such
  as in a closed dialog, pass Query's own `skipToken`: `api.notes.get.queryOptions(noteId ? { noteId } : skipToken)`.
- A direct call has a 30-second deadline. For a slow operation pass a per-call budget, for
  example `api.notes.get({ noteId }, { timeoutMs: 60_000, signal })`. Aborting the signal still
  cancels the wait early. A timeout leaves a write's outcome uncertain. Check it before retrying.
- A range is an object, and a list of values a list: `api.notes.list({ createdAt: { gte: '2026-01-01' }, tags: ['a', 'b'] })`.
- With [`resourceNames`](api-first.md#name-operations-by-resource) the methods nest as the paths do: `api.notes.versions.list({ noteId })`. The
  keys of their queries still belong to the group, so a write to a version asks again for the notes too.
- A [list](#lists) and a search have `infiniteQueryOptions` and `allQueryOptions`. The starter's greetings page asks for its next page
  with `fetchNextPage`.
- Pass `api.notes.update.mutationOptions()` to `useMutation`, and [what it changes is asked again](#refresh-after-a-write).
- Use `api.notes.update.input` for form rules: the starter's search field takes its `maxLength` from
  the operation. Query errors include the declared error codes and decoded field corrections. The page
  [words each code](../reference/standard-errors.md#show-them-to-people).
  See [failures](../../.agents/skills/nube/references/operations.md).
- `createClient` takes `getAccessToken` and optionally `origin` (the page's own by default),
  `fetch`, `signal`, `beforeRequest`, `afterResponse` and `maxResponseBytes`. The two hooks run for each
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

A font is asked for once the styles that name it arrive. To ask for it with the page, write its path in `index.html`, which the
build replaces:

```html
<link rel="preload" href="/app/assets/body.woff2" as="font" type="font/woff2" crossorigin />
```

An address with no file in `public/` answers the app's `index.html` with a `200`: a crawler that asks for `/robots.txt` reads a page
until you add one. A browser asks about the files of `public/` on every visit. To let it keep one for a day, name it in
`public/_headers`:

```text
/favicon.svg
  Cache-Control: public, max-age=86400
```

`vite.build.sourcemap` writes the source maps of the browser's code beside its files, where anybody can read your source.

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
- each route outside a version, such as `routes/hooks/lab-results.post.ts`, and everything below the fixed part of one with a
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

## A page left open during a deployment

A deployment replaces the files of the app, and a page somebody left open still asks for those of its version: the code of the
next page, its styles or a `lazy` component. Cloudflare answers `index.html` in their place, and that page fails. The starter gives
`reloadIfReplaced`, of `@arbol-ai/nube/client`, to the router as its `defaultOnCatch`.

It asks the site which files it serves now. When they are others, it loads the app again at the same address, once, and the person
sees the page they asked for. In the current version, or when the site does not answer, it does nothing and the error stays in view,
so a fault of your own never becomes a page that reloads forever. For a script that is missing TanStack Router may reload once by
itself, and without a network the person then sees the browser's own page.

- The router calls `defaultOnCatch` only beside a `defaultErrorComponent`, or in a route with its own `errorComponent`. The page that
  failed has left the screen by then, so nothing written in it is lost. Text written outside the pages, such as in `__root.tsx`, is.
- To report the error too, call it from a function of yours: `(error) => { report(error); reloadIfReplaced(); }`.
- The router does not see an `import()` of your own, such as one in a click. Call it where you catch that one.

### Keep the files that a deployment did not change

A file's name is its content's hash, and it holds the names of the files it imports. A change in one therefore renames those that
import it, up to the entry, and a visitor downloads them all again. Vite can keep those names in
[an import map](https://vite.dev/config/build-options#build-chunkimportmap) in `index.html` instead, so only what changed is
downloaded. Nube leaves it off, and works with it on:

```ts
// nube.config.ts
vite: { build: { chunkImportMap: true } },
```

It is off because a file can keep its name with other contents, and a browser keeps the old ones for a year. In Vite 8.4.4 it
happens when a package that was loaded with `import()` becomes part of the first page: the page that loads it asks for a stylesheet
that is gone. Vite before 8.3.5 does it in more cases. Before you turn it on, and each time you do that to a package, compare two
builds. A file of the same name must be the same, so this prints nothing:

```sh
diff -rq before/assets after/assets | grep '^Files'
```

Import maps do not apply inside a web worker, so try each one you have. Safari has them from 16.4.

## Browsers

The client and the session of Nube run from Chrome 119, Firefox 121 and Safari 17.4, of March 2024: they use `Promise.withResolvers()` and
expressions with the `v` flag. Vite rewrites the syntax of your own code for older ones, and adds no function they lack.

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
color scheme before the page is painted, needs no `'unsafe-inline'`: the build adds its hash to the directive that governs scripts,
`script-src` or, without one, `default-src`. The build also adds one rule for each file under `/assets/`, named by its content's
hash, so a browser keeps it for a year. `index.html` and `public/` are asked about on every visit and answered `304` when they have
not changed.

The build refuses a rule that keeps every file there, such as `/assets/*` with a `max-age`, `immutable` or
`stale-while-revalidate`. A page [left open during a deployment](#a-page-left-open-during-a-deployment) asks for a file the new
version does not have, and Cloudflare answers `index.html` in its place, with the headers of the file's path. The browser would keep
that HTML under the file's name for as long as the rule says, and the app would stay broken after a rollback.

Cloudflare reads 100 rules. In a larger app the files of the first page get one, then those most pages share. A browser asks about
the rest on each visit, and gets a `304` for those it has, as it does for a file whose name you configure without a hash.

Cloudflare joins the values of every rule that matches a file, so when your `_headers` sets `Cache-Control` for `/assets/`, or for
`/*`, the build adds none.

Keep these files in static assets. Workers KV and R2 add a read to every request and a purge to every deployment, where
Cloudflare already keeps the assets near each visitor, compresses them and serves them without running the Worker.

When the app signs people in, add your identity provider's origin to `connect-src`, and to `frame-src` when its SDK renews
the session in a hidden frame. Your provider's guide has the line. Any other origin the app calls goes in `connect-src` too.
