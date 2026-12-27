# Mount a browser application

A Nube web app is a plain Vite single-page app. A project is one when `index.html` sits at
its root, and its source lives in `app/`. Cloudflare serves the build as static assets without
running the Worker, and the Worker answers the API. Nube does no server-side rendering: never add
`renderToString`, hydration or a server function, and read data through the API client. Pages are
routed by their files in `app/routes/` with TanStack Router, which Nube runs.

Use one design system for every screen, including dashboards, account controls, extensions
and agent conversations. Keep enrollment in the application that owns it. For a new project
use the web starter's pinned peers: `react`, `react-dom`, `@tanstack/react-query` and
`@tanstack/react-router`. Nube brings
the Vite plugins of TanStack Router and React itself. For what the router does, such as links, loaders and the search
of an address, read the pages of the installed version, below `node_modules/@tanstack/react-router/skills/`. Leave out
their setup and their server rendering. Integrate existing screens through the project's shared controls.

## Set up the design system

Follow the installed UI library's own guide and check its peer versions for the selected
release. Install optional peers only for entries in use. Import its stylesheet once from
`app/main.tsx`, such as `'./theme.css'`, and include `vite/client` in the TypeScript `types`
list to type side-effect imports of CSS.

Use the library's components, icons and tokens. Keep visible labels and keyboard focus. Pair
every status color with text. Use the project's locale files. Add the library's own check
to the existing check command and include any other UI source roots. Review
[install script permissions](activation.md) before adding a package that ships a `postinstall`.

## One shell and one router

The [web apps guide](https://github.com/getarbol/nube/blob/main/docs/guides/web-apps.md) is the reference for `nube.config.ts`, `app/main.tsx`, the root route,
the generated client's options, what Cloudflare serves and the response headers. Keep to these
decisions:

1. Keep `index.html` at the project root with `<div id="root"></div>` and the module entry
   `/app/main.tsx`. Nube runs TanStack Router's plugin, which writes `app/routeTree.gen.ts`: never
   edit it by hand. TanStack Router is the only router, and the build refuses a web app without
   `app/routes/__root.tsx`. Nube guards no browser route: the API checks every call.
2. Declare the router context once in `app/routes/__root.tsx`: `api: Api` from `#nube/client`
   and the `queryClient`. Keep domain components under `app/features/`.
3. `app/main.tsx` makes the typed client, the query cache and the router inside `Authenticated`, so
   each person in each organization has their own. Never move them to the top of a module. The client
   is generated at `.nube/client.ts` for a web project only.
4. Set `defaultPreloadStaleTime: 0` in the router, so the query cache alone says what is old.
5. Give the query cache `mutationCache: new MutationCache({ onSettled: refreshAfterWrite })`, of
   `@arbol-ai/nube/client`. Without it nothing is asked again after a write.
6. Give the router a `defaultErrorComponent` and `reloadIfReplaced`, of `@arbol-ai/nube/client`, as
   `defaultOnCatch`: a page left open during a deployment then loads the new version. Write no
   reload of your own.

## Sign people in

`app/auth.tsx` is the only file that knows the identity provider, and exports `Authenticated`,
`getAccessToken` and `useSession` for all of them. To add or change the provider, call its entry there with its
settings, as its page shows, and leave the pages alone: they read who is signed in from `useSession`.
[Auth0's](https://github.com/getarbol/nube/blob/main/docs/guides/auth0.md) is `auth0Session` of
`@arbol-ai/nube/auth0/react`, [Clerk's](https://github.com/getarbol/nube/blob/main/docs/guides/clerk.md)
`clerkSession` of `@arbol-ai/nube/clerk/react`, and
[WorkOS's](https://github.com/getarbol/nube/blob/main/docs/guides/workos.md) `workosSession` of
`@arbol-ai/nube/workos/react`, whose `domain` is set before the first real person signs in. The starter calls
`defineSession` of `@arbol-ai/nube/react` without a provider: it knows only the developer of `vp dev`, and
signs nobody in once it is built.

- Keep that file to settings. Nube starts the sign-in once, shows a failed one with a button, starts the app
  again for another person or organization, and hides a page that comes back with Back until its token is
  renewed for the same person. Write none of it, nor a listener of `pageshow`. What a team changes is an option:
  `failed` and `loading`.
- For a provider without an entry, pass `provider`, a `SessionProvider` over the provider's own browser SDK: see
  [another provider](https://github.com/getarbol/nube/blob/main/docs/guides/web-apps.md#another-provider).
- Every API call sends what `getAccessToken` returns as a bearer: an access token for the API's audience at
  the origin the app is served from, `<origin>/api` by default, so a Preview asks for its own URL, and
  `null` when nobody is signed in. It never redirects, since a preload calls it. See [identity](identity.md).
- After the API refuses a token the client asks once more, with `forceRefresh: true`, and sends the call
  again: never write a retry on 401 of your own.
- When the session has ended, calls fail with `UNAUTHORIZED`: offer a reload there, which signs the person in
  and comes back to the page, and `signOut` of `useSession` beside it, for a session the API never admits.
- A `VITE_` variable ships in the browser bundle: keep server credentials out of browser code, HTML, public
  assets and client-exposed variables. `VITE_DEVELOPMENT_TOKEN`, in the ignored `.env.development.local`, is
  admitted only on localhost under `vp dev`.
- Register the app's exact HTTPS origin and redirect URI with your identity provider for each environment.

Follow an address that comes from outside the code, such as the `returnTo` of a sign-in, through
`localPath` of `@arbol-ai/nube/client`: it answers a page of this site, or `/`.

## Keep the Worker's paths and headers

- Only the API base path, the health path, `/.well-known`, `/mcp`, the OAuth client document and
  each route outside a version run the Worker; every other address gets a file or `index.html`. A
  `runWorkerFirst` of your own replaces the whole list, so name every path the Worker owns.
  Cloudflare accepts at most 100 patterns: keep those to the few raw responses that need the
  Worker.
- Keep the API below a base path, `/api` by default; a web app refuses an empty or `/` base path.
- Import images, fonts and styles from `app/assets/`, so the build hashes them. Keep `public/` for
  addresses that must not change, such as `robots.txt`: one that is missing there answers `index.html`
  with a 200. Load a heavy component with React's `lazy`.
- Give no `max-age`, `immutable` or `stale-while-revalidate` to `/assets/*` in `public/_headers`: the build writes a rule per file
  and refuses that one, which would also keep the HTML that answers for a file of another version.
- Leave Vite's `chunkImportMap` off unless a measured download asks for it, and read the web apps guide first:
  a file can keep its name with other contents.
- The app's headers come from `public/_headers`, which applies to asset responses only. Add your
  identity provider's origin to `connect-src` when the app signs people in.

## Share the operation with a page

For the generated `api.notes.get` operation, render the same query the loader prefetched.

```tsx
// app/routes/notes/$id.tsx
import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';

const NotePage = () => {
  const { api } = Route.useRouteContext();
  const { id } = Route.useParams();
  const { data } = useSuspenseQuery(api.notes.get.queryOptions({ noteId: id }));
  return <h1>{data.title}</h1>;
};

export const Route = createFileRoute('/notes/$id')({
  loader: ({ context: { api, queryClient }, params }) =>
    queryClient.query({ ...api.notes.get.queryOptions({ noteId: params.id }), staleTime: 'static' }),
  component: NotePage,
});
```

Here `$id` is the browser route parameter. Map it to the operation's `noteId` explicitly.
The server enforces every action: a call without the scope fails with 403 and the page
renders that failure. To hide an edit control, ask `can(me.permissions, api.notes.update)` of
`@arbol-ai/nube/client`, with the `auth.permissions` that a route of your own answers. Keep what a person read in the
query cache alone: `Authenticated` starts it again for another person or organization, and nothing
does that for a module's variable or `localStorage`.

- A list a person pages is `useInfiniteQuery(api.notes.list.infiniteQueryOptions({ limit: 50 }))`, and a short one read whole, such as
  the options of a filter, `useQuery(api.folders.list.allQueryOptions({}))`. The `data` of both is the list of items: never flatten
  pages. Keep search, filters and selection in the URL when safe to share. Never put sensitive values there.
- The type of an answer follows `expand`: `expand: ['author']` gives the author and leaving it out the id. When it depends on the person, write
  `expand: [can(me.permissions, api.authors.list) && 'author']`, whose type is either. Never write a helper that tells an id from an object.
- Read with `queryClient.query` and `queryClient.infiniteQuery` outside a component. `ensureQueryData`, `fetchQuery`, `prefetchQuery` and those of
  infinite queries are deprecated: add `staleTime: 'static'` to take what the cache has.
- Bind forms to the operation's `input`. Spread `mutationOptions()` in `useMutation` and add the page's own `onSuccess`: `refreshAfterWrite` asks
  again for the group and for the `invalidates` declared at the operation, so never invalidate them in the page. Reuse `formIssues` from
  `@arbol-ai/nube/client` for field errors and keep unmatched issues in a summary.
- Design loading, empty, unavailable, permission-denied, success and ambiguous-write states.
  Preserve unsaved edits. Use accessible labels, keyboard navigation and localized text.
  Confirm irreversible actions and avoid automatic retries of uncertain mutations.
- Another build target of the same project passes its own `origin`, `getAccessToken` and
  optionally `fetch` to `createClient`. Avoid parallel request wrappers, hand-written DTOs
  or duplicated cache keys.

Check the browser build for accidental server imports. The router plugin owns
`app/routeTree.gen.ts`: never edit it by hand. See
[web apps](https://github.com/getarbol/nube/blob/main/docs/guides/web-apps.md).

For a [Chrome extension](https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/basics),
keep the manifest, service worker and extension UI in their own build target. Use minimum host
permissions and one typed client. Treat messages from pages as untrusted. Recheck sender
and active organization before an action. Keep provider secrets on the Worker. A suspended
extension service worker cannot own a durable job.
