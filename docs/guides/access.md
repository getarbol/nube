# Decide access to one resource

A scope says what a caller may do in its organization. It cannot say that Ana may edit _this_ project. That
second question is fine-grained authorization, FGA. Nube asks it the way
[OpenID AuthZEN](https://openid.net/specs/authorization-api-1_0.html), a standard for asking who may do what, writes
it: a **subject**, an **action** and a **resource** answer a **decision**. So the contract of a route stays the same
whoever decides. AuthZEN is not Auth0, the company, whose entry is `/auth0`.

## Choose where the decision lives

| The rule                                                                      | Where                                                          | Why                                                                       |
| ----------------------------------------------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Everyone with a role may do it anywhere in the organization                   | A [scope](scopes.md) in the token                              | It costs no call, and MCP and OpenAPI list it                             |
| It follows from the record: its author, its status                            | The handler, after reading the record                          | Only the row knows, and one query answers                                 |
| People share resources with people, or roles hold on one project or workspace | A policy service, through `access.ts`                          | Grants change without a new token, and one place answers for every Worker |
| Millions of rows, such as each note                                           | The policy service for the parent, then a join in the database | A service per row would be a call per row                                 |

A policy decision never replaces the tenant filter. Read the record under `auth.organizationId` too.

## Name the resources and who decides

```ts
// access.ts
import { defineAccess } from '@arbol-ai/nube';
import { workosAccess } from '@arbol-ai/nube/workos';

export default defineAccess({
  resources: { workspace: ['read'], project: ['read', 'edit'] },
  provider: workosAccess((env) => ({ apiKey: env.WORKOS_API_KEY })),
});
```

`nube prepare` types every rule and question from `resources`: an action it does not list is a type error, and the
build refuses it.

Who signs callers in and who decides are two choices, and a project may make each with another service:

| I want to                                     | With WorkOS                                                                        | With Auth0                                                               | With Clerk                                                          | With any AuthZEN service                         |
| --------------------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------- | ------------------------------------------------ |
| Admit callers, in `verifier.ts`               | `workosAuth`, of `/workos`                                                         | `auth0Auth`, of `/auth0`                                                 | `clerkAuth`, of `/clerk`                                            | Not what it is for: it never says who is calling |
| Decide access to one resource, in `access.ts` | `workosAccess`, of `/workos`, which asks [WorkOS FGA](https://workos.com/docs/fga) | `auth0Access`, of `/auth0`, which asks [Auth0 FGA](https://docs.fga.dev) | Clerk has no such service: use your own code or any AuthZEN service | `authzenAccess`, of `/access/authzen`            |

Your own code is an object with `{ evaluate, search }`, such as one that reads a table of grants.

## State the access in the route's contract

```ts
// routes/v1/projects/$projectId.patch.ts
import { defineHandler, t } from '@arbol-ai/nube';

import { Scope } from '#auth';
import { Project } from '#lib/projects';

export default defineHandler({
  description: 'Rename a project.',
  permissions: [Scope.PROJECTS_WRITE],
  access: { action: 'edit', resource: 'project', id: 'projectId' },
  input: {
    projectId: t.String({ description: 'The project.' }),
    name: t.String({ description: 'Its new name.' }),
  },
  output: Project,
  errors: ['PROJECT_NOT_FOUND'],
  mcp: 'rename_project',
  async handler({ input, projects, errors }) {
    const project = await projects.rename(input.projectId, input.name);
    if (!project) {
      throw errors.PROJECT_NOT_FOUND();
    }
    return project;
  },
});
```

`id` is the input field that identifies the resource: a required text field, never null and without a codec. Execution checks the scopes, then the
input, then the access, and only then runs the handler, over HTTP and MCP alike. The OpenAPI document says so in
`x-access`.

| Decision                                                     | Answer                                                                  |
| ------------------------------------------------------------ | ----------------------------------------------------------------------- |
| Allowed                                                      | The handler runs                                                        |
| Denied, an empty id, or a resource the service does not know | `403 FORBIDDEN`                                                         |
| The service failed, or answered no decision                  | `503 UPSTREAM_UNAVAILABLE`, and the log line `nube.access.check_failed` |
| No answer in three seconds                                   | `504 UPSTREAM_TIMEOUT`                                                  |

A service that answers 502, 503 or 504, or drops the connection, is asked once more within those three seconds. One that
refuses, with a 401, a 403 or a 429, is not. The error beside the log line says which service it was and its status:
`ProjectError: api.workos.com answered 401. Check the credential this Worker sends it.`

A call that runs as a [task](durable-objects.md) asks when it runs, with the claims its caller had. Its result
stays readable by the person who started it until the task expires, even when their access ends before that. Keep
`task.ttlMs` short for a sensitive operation.

## Ask inside a handler

Ask with `access.check` when the resource is not in the input. Each question reaches the provider once per request,
whoever repeats it:

```ts
const canEdit = await access.check('edit', 'project', note.projectId);
```

**Await every answer of `access`**, a write's too. A promise is always true, so `if (!access.check(…))` refuses nobody. `vp lint`
[says so](lint-and-format.md#the-guardrails), and a call that answers with one never awaited is an `INTERNAL_ERROR` whose log names it.
What the handler did by then stays done, so correct it when the lint says it. Start several and await them later, or together, as you
like.

For a list, ask for the ids once and filter the query with them. Never check row by row:

```ts
const projectIds = await access.list('read', 'project', { type: 'workspace', id: input.workspaceId });
const rows = await db.query.projects.findMany({
  where: { organizationId: auth.organizationId, id: { in: [...projectIds] } },
});
```

The third argument is the parent they are in. WorkOS requires it, unless `access.ts` says that the type is
[directly in the organization](#say-what-exists-and-who-has-a-role). Auth0 FGA lists the whole organization without it. A
list reads up to ten pages of the provider, a thousand of WorkOS's, and fails beyond them, never answering a part.

Whoever may do it on the parent is given all that is in it, so an administrator meets that limit first. For a parent that may hold more,
give it an action that says so, such as `read-projects`, and ask for the ids of everybody else:

```ts
const { workspaceId } = input;
const readsAll = await access.check('read-projects', 'workspace', workspaceId);
const ids = readsAll
  ? undefined
  : await access.list('read', 'project', { type: 'workspace', id: workspaceId });
const rows = await db.query.projects.findMany({
  where: { organizationId: auth.organizationId, workspaceId, ...(ids ? { id: { in: [...ids] } } : {}) },
});
```

Give that action to the roles that may read every project of the workspace, and to no other.

## Say what exists and who has a role

Somebody has to tell the policy service that a project exists, which workspace it is in and that Ana owns it. A handler
says so with the same `access`, about the types that `access.ts` states in full:

```ts
resources: {
  workspace: { actions: ['read', 'create-project'], roles: ['workspace-admin'] },
  project: {
    parent: 'workspace',
    actions: ['read', 'edit', 'share', 'delete'],
    roles: ['project-owner', 'project-editor', 'project-viewer'],
  },
  note: ['read'], // The short form: handlers ask about it and write nothing.
},
```

`parent` is the type one is in, or a list of them when it may be in several. A type that states none is directly in the
organization, and `access.list('read', 'workspace')` lists those without a parent. What each role lets people do stays in
the policy service.

| A handler says                                                                             | And in the end                                                             |
| ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| `access.register('project', id, { parent: { type: 'workspace', id: workspaceId }, name })` | The project is held, in that workspace. Say it again to move it            |
| `access.unregister('project', id)`                                                         | Nothing is left of it, of what is in it, or of the roles on them           |
| `access.grant('project', id, { user, role })`, or `{ group, role }`                        | They have that role on it, and no other of those `access.ts` declares      |
| `access.revoke('project', id, { user })`, or `{ group }`                                   | They have none of those roles on it. What they may do by other means stays |

Each says how things are to end, so saying it twice is the same as once, and a retry finishes what a failure cut short.

### Create with the access first, and move or delete with the row first

Then no row is ever without its access, and until the last step whoever began can begin again.

```ts
// routes/v1/workspaces/$workspaceId/projects.post.ts
export default defineHandler({
  description: 'Create a project in a workspace.',
  permissions: [Scope.PROJECTS_WRITE],
  access: { action: 'create-project', resource: 'workspace', id: 'workspaceId' },
  actorKinds: ['user'],
  input: { workspaceId: WorkspaceId.schema, name: t.String({ description: 'Its name.' }) },
  output: Project,
  async handler({ input, principal, access, projects }) {
    const id = ProjectId.create();
    await access.register('project', id, { parent: { type: 'workspace', id: input.workspaceId } });
    await access.grant('project', id, { user: principal.actorId, role: 'project-owner' });
    return await projects.insert({ id, workspaceId: input.workspaceId, name: input.name });
  },
});
```

**Make the id here**, with [`defineId`](ids.md), and never take it from the caller. `register` also moves what exists, so an id
somebody chose could be that of a project they may not touch.

To move one, the contract asks for the access to the project, and the handler for the access to where it goes:

```ts
if (!(await access.check('create-project', 'workspace', input.workspaceId))) {
  throw errors.FORBIDDEN();
}
await projects.move(input.projectId, input.workspaceId);
await access.register('project', input.projectId, { parent: { type: 'workspace', id: input.workspaceId } });
```

To delete one, go on when its row is already gone, since the call may be the retry of one that stopped there:

```ts
await projects.remove(input.projectId);
await access.unregister('project', input.projectId);
```

`unregister` forgets what is in the resource too. Remove the rows below in the transaction that removes the row, as a
cascading foreign key does, or nobody could open them. Make neither call inside a transaction, which would wait for
another service while it holds a connection.

| What fails                   | What is left                                                 | Calling again   |
| ---------------------------- | ------------------------------------------------------------ | --------------- |
| Creating, at any step        | No row. At most a resource without one, which opens nothing  | Creates another |
| Giving or taking back a role | What there was, or the change already made                   | Finishes        |
| Moving, after the row        | The row in the new workspace, with the access of the old one | Finishes        |
| Deleting, after the row      | A resource without a row, which opens nothing                | Finishes        |

### Let people share

```ts
// routes/v1/projects/$projectId/people/$userId.put.ts
export default defineHandler({
  description: 'Give a colleague a role on a project.',
  permissions: [Scope.PROJECTS_WRITE],
  access: { action: 'share', resource: 'project', id: 'projectId' },
  input: {
    projectId: ProjectId.schema,
    userId: t.String({ description: 'The colleague.' }),
    role: t.Enum(['project-editor', 'project-viewer'], { description: 'What they may do.' }),
  },
  async handler({ input: { projectId, userId, role }, access, errors }) {
    const sharers = await access.listPeople('project', projectId, 'share');
    if (sharers.some((person) => person.id === userId && person.role === 'project-owner')) {
      throw errors.FORBIDDEN();
    }
    await access.grant('project', projectId, { user: userId, role });
  },
});
```

**`grant` and `revoke` take away any role that `access.ts` declares**, an owner's too, so without that question whoever may share could
leave a project with no owner. Ask it in the route that takes a role back as well. Whoever may share also gives any role the input takes,
whatever their own: leave out those they should not give, as `project-owner` here. To hand a project over, write an operation with an
action of its own, which gives the new owner their role before it takes the old one's.

Someone who is no active member of the caller's organization, or a group that is not of it, is
`400 INVALID_INPUT` with the correction `NOT_IN_ORGANIZATION`, and nothing is given.

Start as many as you need at once. Six run at a time, since a Worker
[waits for six answers at once](https://developers.cloudflare.com/workers/platform/limits/#simultaneous-open-connections), and
each has three seconds of its own:

```ts
const changes = await Promise.allSettled(
  input.people.map(({ userId, role }) => access.grant('project', input.projectId, { user: userId, role }))
);
const unconfirmed = input.people.filter((_, index) => changes[index]?.status === 'rejected');
```

One that got no answer in time may have been made all the same. Give it again, which ends as once.

A write with no answer fails the call as a question does, with the log line `nube.access.write_failed`. After any write,
`access.check` asks again: what it answered before no longer stands.

Records that existed before are registered by an operation that goes through them. `register` takes one it holds already.

## Show who has access and what will work

`access.listActions` answers what the caller may do to one resource, for a page to show only the buttons that will work. The
route behind each button still states its own `access`:

```ts
const actions = await access.listActions('project', input.projectId); // ['read', 'edit']
```

`access.listPeople` answers everyone who may do something to it, for the page where people share:

```ts
// routes/v1/projects/$projectId/people/index.get.ts
const Person = t.Object({
  id: t.String({ description: 'Their id.' }),
  role: t.Optional(
    t.Enum(['project-owner', 'project-editor', 'project-viewer'], {
      description: 'Their role on the project itself. Absent when they may by one on what it is in.',
    })
  ),
  group: t.Optional(
    t.Object(
      { id: t.String({ description: 'Its id.' }), name: t.String({ description: 'Its name.' }) },
      { description: 'The group that was given the role.' }
    )
  ),
  name: t.Optional(t.String({ description: 'What they are called.' })),
  email: t.Optional(t.String({ description: 'Where they get their mail.' })),
});

export default defineHandler({
  description: 'List who has access to a project.',
  permissions: [Scope.PROJECTS_READ],
  access: { action: 'share', resource: 'project', id: 'projectId' },
  input: { projectId: ProjectId.schema },
  output: { people: t.Array(Person) },
  async handler({ input, access }) {
    return { people: await access.listPeople('project', input.projectId, 'read') };
  },
});
```

- **Names and emails are personal data.** State an action such as `share` on the route that answers them, so whoever only reads
  the project does not read its people. Nube writes none in a log.
- **A role without a `group` is theirs**, and `grant` and `revoke` change it. One with a `group` is the group's, and changes for
  everyone in it.
- **Whoever has no role may by one further up**, such as an administrator of the workspace. Show them, since they have access, and
  offer nothing to take back there.
- **All of them or an error.** It reads ten pages, as `access.list` does. Past those, ask about an action that fewer may do, such
  as `edit`.

## Decide with WorkOS

`workosAccess` asks about the caller's **organization membership**, which holds the roles WorkOS assigns per
resource.

- **Resources** are named by your own ids, which `access.register` gives WorkOS as the external id. It has a
  [soft limit of 5,000 of a type](https://workos.com/docs/fga/resources) in each organization: register what people share one
  by one, such as a project, and decide on its notes by the project.
- **Types, permissions and roles** are created in the WorkOS Dashboard, by the names of `access.ts`. A permission is
  `<resource>:<action>`, `project:edit`. The setting `permission` names them otherwise. One that WorkOS does not have denies
  everybody, as one nobody was given does: check each action with somebody who has the role.
- **Only the roles `access.ts` declares** are replaced by `grant` and taken by `revoke`. Another one, which somebody gave in the
  Dashboard, stays, and so does one that a group gives the person.
- **More than a thousand roles on one resource**, of people and of the groups they are in, are not read at once: `listPeople` then asks
  about each person it found, one request for each. Ask it about an action that few may do, such as `share`.
- **A change holds from the next question on.** That of a group reaches its people
  [after a brief delay](https://workos.com/docs/authkit/group-role-assignments).
- **The name** is what an administrator reads in the Dashboard. It is the id unless you pass one, and WorkOS takes the first 48
  characters: pass nothing there that should not leave your Worker.
- **The membership** is read from the token's `organization_membership_id`, which costs no call. Add it with a
  [JWT template](https://workos.com/docs/authkit/jwt-templates), or name another claim in the setting `membershipClaim`. It
  counts only when the token's `sub` and `org_id` are this caller's. Without the claim, Nube looks up the active
  membership once per request. A service whose callers [sign in with WorkOS](workos.md) has the claim
  for every person, whatever their credential.
- **A list answers what `check` allows**, also to a person whose role is on something further up, such as an administrator of
  the organization. WorkOS documents that it [does not list those yet](https://workos.com/docs/fga/resource-discovery), so Nube asks
  first whether the caller may do it on the parent, which means on all that is in it. That is three requests, and one more for
  each hundred resources after the first.
- **The organization itself** is a resource that WorkOS makes, for what no single project decides. Name its actions, such as
  `organization: ['invite']`, and ask with `access.check('invite', 'organization', auth.organizationId)`. It costs one more
  request in each call that asks. A scope answers the same from the token, at no cost, whenever the action has one.
- **Services are denied.** A client credentials token or an organization API key has no membership, so it can be given no
  role either. Declare `actorKinds: ['user']` on the route so the contract says it, or give services scopes of their own.

Each call to WorkOS adds to the latency of the route: check the token's scope first, which Nube always does, and put the
membership in the token. With it there:

| A handler asks or says                            | Requests to WorkOS                                             |
| ------------------------------------------------- | -------------------------------------------------------------- |
| `check`                                           | 1                                                              |
| `list`                                            | 3, and 1 more for each hundred resources after the first       |
| `listActions`                                     | 1                                                              |
| `listPeople`                                      | 2, and 1 more for each hundred people or roles after the first |
| `register`                                        | 1, or 2 when WorkOS holds it already                           |
| `unregister`                                      | 1                                                              |
| `grant` or `revoke` for the caller                | 1                                                              |
| `grant` or `revoke` for a group or another person | 2, and 2 more when a group gives that person a role on it      |
| Any question about the organization itself        | 1 more, the first time in a call                               |

Keep `WORKOS_API_KEY` in a Worker secret, declared with `bindings.secret()` or in `secretsStore`.

## Decide with Auth0 FGA

```ts
provider: auth0Access((env) => ({
  url: env.FGA_API_URL, // https://api.us1.fga.dev, or that of your region.
  storeId: env.FGA_STORE_ID,
  clientId: env.FGA_CLIENT_ID,
  clientSecret: env.FGA_CLIENT_SECRET,
})),
```

[Auth0 FGA](https://docs.fga.dev) shows the four [when you create a client](https://docs.fga.dev/integration/getting-your-api-keys).
Keep the secret in a Worker secret, declared with `bindings.secret()` or in `secretsStore`. The store takes
[an authorization model](https://docs.fga.dev/modeling), which says what each role lets people do. For the `access.ts`
[above](#say-what-exists-and-who-has-a-role):

```text
model
  schema 1.1

type user

type organization
  relations
    define member: [user]

type group
  relations
    define organization: [organization]
    define member: [user]

type workspace
  relations
    define organization: [organization]
    define workspace-admin: [user, group#member]
    define read: workspace-admin
    define create-project: workspace-admin

type project
  relations
    define workspace: [workspace]
    define organization: organization from workspace
    define project-owner: [user, group#member]
    define project-editor: [user, group#member]
    define project-viewer: [user, group#member]
    define share: project-owner or workspace-admin from workspace
    define delete: share
    define edit: share or project-editor
    define read: edit or project-viewer
```

- **Every type declares `organization`.** A store holds the resources of all your customers, and people may be in several. So each
  question also asks whether the resource is of the caller's organization, and denies one that is not, whatever role they have on it.
- **What a type is in** is a relation with the name of its `parent`, which `register` writes: `workspace`, or `organization` for a type
  that states none. `register` throws rather than move a resource into one that is in it.
- **Two writes that cross**, such as a project registered in a workspace while that is unregistered, can leave a resource in nothing.
  Nobody has access to it then. `register` it again to place it, or `unregister` it, or what it was in, to forget it.
- **A role** is a relation by its name in `access.ts`, which `grant` and `revoke` write. A role that `access.ts` does not declare stays.
- **An action** is a relation by its name too, which nobody writes. The setting `relation` names them otherwise:
  `` relation: (action) => `can_${action}` ``. One the model lacks fails with `UPSTREAM_UNAVAILABLE`, and the log says so.
- **Who is in an organization** the store has to be told, as `user:<id> member organization:<org_id>`. Without it, `access.grant` answers
  `NOT_IN_ORGANIZATION` for anybody but the caller, whose token says it.
  [Auth0 Relationship Sync](https://docs.fga.dev/relationship-sync/use-cases/b2b-organizations) writes exactly that when people join and
  leave, and is in Early Access. Without it, write it yourself, with FGA's SDK, where your project adds a member, and take it where
  your project removes one. `access.listPeople` names nobody the store does not have as a member, but for the caller. Somebody who left
  keeps their access until their token expires, since each question is about the organization of the token.
- **A group** is an object of the type `group` with its `organization` and its `member`s, written the same way. Its id is what
  `access.grant` takes and all that `access.listPeople` knows of it, so its `name` is the id. People have no name or email there either.
  Somebody without a role of their own has that of their group when it lets them do what was asked.
- **A machine** is `service:<client id>`. Add `type service` to the model and to the roles it may have, and write its role yourself:
  `access.grant` gives them to people and groups.
- **`modelId`** holds the Worker to one model, so that a new one takes effect with a deployment. Left out, the store's latest decides.
- **A change holds from the next question on.** FGA keeps answers for
  [up to 20 seconds](https://docs.fga.dev/writing-data/consistency-modes), and Nube asks it to use none. Another region can take a moment
  to know what this one wrote.
- **A list is whole, or an error.** FGA ends one of resources at 10,000 of a type and one of people at 250, or after three seconds,
  without saying that there are more, and an OpenFGA server ends both at 1,000. Nube throws at exactly any of those numbers.
- **An id with a space, a colon or a `#`** fits in no store, nor does one of over 256 characters with its type, or 512 for a person.
  `defineId` makes none. Such an id is denied, and `register` refuses it.

| A handler asks or says   | Requests to Auth0 FGA                                                                                                                                                                 |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `check` or `listActions` | 1, which counts as one check for each action and one more                                                                                                                             |
| `list`                   | 2: two lists without a parent, and one list directly in the organization. 3 in any other parent, one of them a list. 1 more for each hundred that a parent holds                      |
| `listPeople`             | 4, one of them a list, and one that counts as a check for each person and each group. 1 more for each fifty of those, and 1 more list for each group whose role lets its people do it |
| `register`               | 3. To move a resource of a type that can be in itself, such as a folder in a folder, 1 more for each one it will be in                                                                |
| `grant` or `revoke`      | 2, or 3 to grant another person or a group                                                                                                                                            |
| `unregister`             | 3, and 1 for each type that may be in it. For each one it holds, 2 and the same                                                                                                       |

The [free trial](https://docs.fga.dev/subscription-plans) allows 20 checks a second and 10 lists of each kind a minute, and is not for
production. `unregister` stops after three seconds or at a limit, with what is left still in its place: say it again to go on. When a
resource holds hundreds, unregister them in parts first, from a [task](background-work.md).

[OpenFGA](https://openfga.dev), the open source server that Auth0 FGA runs, takes the same model on your machine or on a server of your
own. Name its `url` and its `storeId`, and give the key it asks for as `apiToken` in place of the client. HTTP is admitted on
`localhost` alone. Try the model with [`fga model test`](https://docs.fga.dev/modeling/testing) before a store takes it.

## Decide with an AuthZEN service

```ts
provider: authzenAccess((env) => ({
  url: 'https://pdp.example.com',
  headers: { authorization: `Bearer ${env.PDP_TOKEN}` },
})),
```

Nube posts to `/access/v1/evaluation` and `/access/v1/search/resource`, or to the `endpoints` you give, with the
request id in `X-Request-ID`. The subject is `{ type: 'user' | 'service', id, properties: { organization_id } }`.
The parent of a list travels in the resource's `properties.parent`. The service has to compare `organization_id` with the organization
of the resource, which the question names by its type and id alone, or a role in one customer's organization would open another's.

When the token is in a Secrets Store, make the function `async` and write `await env.PDP_TOKEN.get()`. `access.listActions` asks
the service about each action, and `access.listPeople` does not compile with it.

`authzenAccess` refuses an address below `auth0.com` or `fga.dev`. Auth0 FGA does not speak AuthZEN: `auth0Access` asks it.

## Decide with your own code

```ts
provider: {
  async evaluate({ subject, action, resource }, { env, principal }) {
    const grant = await findGrant(env, principal.organizationId, { memberId: subject.id, projectId: resource.id });
    return grant?.actions.includes(action.name) ?? false;
  },
},
```

Answer `true` or `false` and nothing else. Throw when you could not decide: a throw is never a denial or a grant.

It is asked before `context.ts` runs, so it reads `env` and the caller, and no `db` of the request. Add
`search`, `searchPeople`, `register`, `unregister`, `grant` and `revoke` as your handlers need them: a verb the provider cannot
answer is a type error where a handler calls it. `searchActions` answers `access.listActions` at once, which asks `evaluate` about
each action without it. When the grants are in a table of your own, write them in the handler instead, in the transaction that
writes the row: then there is no order to keep.

## Check it

Test three callers: one with the role, one without it and one of another organization. When WorkOS decides, `createTestWorkos`
holds what the test says and answers as WorkOS does, so your own `verifier.ts`, `access.ts` and handlers run as in production:

```ts
// tests/people.test.ts
import { mcp } from '@arbol-ai/nube/mcp';
import { createTestHandler, createTestWorkos } from '@arbol-ai/nube/testing';
import { afterEach, beforeEach, expect, it, vi } from 'vite-plus/test';

import { app } from '../.nube/app';
import { application, worker } from '../.nube/config';
import { Scope } from '../auth';
import { ProjectId } from '../lib/projects';

const { origin, tokens } = application;
const handler = createTestHandler(app, {
  ...worker.http,
  // When the project serves MCP.
  transports: [mcp({ scope: false })],
});
const id = ProjectId.create();

let workos: ReturnType<typeof createTestWorkos>;
beforeEach(() => {
  workos = createTestWorkos({
    issuer: tokens.issuer,
    origin,
    permissions: [Scope.PROJECTS_READ],
    // As your WorkOS Dashboard has them.
    roles: { 'project-owner': ['project:read', 'project:share'], 'project-viewer': ['project:read'] },
  });
  workos.register('project', id);
  workos.grant('project', id, { user: 'user_ANA', role: 'project-owner' });
  workos.grant('project', id, { user: 'user_LUIS', role: 'project-viewer' });
  vi.stubGlobal('fetch', workos.fetch());
});
afterEach(() => {
  vi.unstubAllGlobals();
});

/** The status that somebody who asks for the people of the project gets. */
const statusFor = async (session: string) => {
  const headers = { authorization: `Bearer ${session}` };
  const request = new Request(`${origin}/api/v1/projects/${id}/people`, { headers });
  return (await handler(request, workos.env)).status;
};

it('says who has access to a project only to whoever may share it', async () => {
  expect(await statusFor(workos.sessionOf('user_ANA'))).toBe(200);
  expect(await statusFor(workos.sessionOf('user_LUIS'))).toBe(403);
  expect(await statusFor(workos.sessionOf('user_ANA', { organizationId: 'org_OTHER' }))).toBe(403);
});
```

- **Callers act in `org_TEST`**, which is `workos.organizationId`, unless the test names another. Your handlers read rows under
  `auth.organizationId`, so give that one to those the test makes.
- **`permissions`** are the scopes of everybody, through the role `member`. `workos.sessionOf('user_EVA', { role })` gives one
  person another role in the whole organization.
- **A role is for one type of resource**, as at WorkOS: the stand-in refuses `project-viewer` on a workspace once it was given on a
  project.
- **What your handlers write counts at once**: share a project as Ana and open it as Luis, then take his role back and open it
  again.
- **A group** exists only in WorkOS, so the test makes it: `workos.group('Sales', ['user_LUIS'])` answers the id to grant.
- **`workos.outage.isDown = true`** makes WorkOS stop answering, and each route then answers `UPSTREAM_UNAVAILABLE`.

When Auth0 FGA decides, `createTestAuth0` takes the same place, with the same names: `roles`, `register`, `grant`, `group`, `sessionOf`
and `outage`. Three things differ:

- **People** have the ids of Auth0: `auth0.sessionOf('auth0|ANA')`. Whoever the test names is a member of the organization from then on.
- **`auth0.group('sales', ['auth0|LUIS'])`** takes the id of the group, which is all that a store knows of it.
- **`permissions`** are the scopes of everybody. `auth0.sessionOf('auth0|EVA', { permissions })` gives one person others.

With another provider, name one of your own in the test, such as `{ evaluate: async () => false }`. No stand-in knows the roles
of your Dashboard or your authorization model: try them in [an isolated environment](staging.md).
