# Design scopes

A scope is one permission a token carries, such as `notebook:notes:read`. This guide shows how
to name a service's scopes, how to define them once in `auth.ts`, and how a set of more than a
hundred stays readable. [Authentication and scopes](authentication-and-scopes.md) covers how a
token is verified and how a route requires a scope.

## The format

```text
<namespace>:<resource>:<action>[:<constraint>]
 notebook  : notes    : read
 workspace : lab-results : release
 workspace : tasks    : read   : own
```

| Part         | What it is                                                        | Examples                    |
| ------------ | ----------------------------------------------------------------- | --------------------------- |
| `namespace`  | The service, so several services can share one issuer             | `notebook`, `workspace`     |
| `resource`   | The plural noun of the route's path, in kebab-case                | `notes`, `care-plans`       |
| `action`     | What the caller may do to it: `read`, `write`, or one domain verb | `read`, `approve`, `export` |
| `constraint` | Optional: narrows the action, such as to the caller's own records | `own`                       |

Every part is lowercase kebab-case. OAuth 2.0 (RFC 6749, section 3.3) lets a scope be any
case-sensitive string without spaces, so these names travel unchanged in the `scope` claim, in
`WWW-Authenticate` and in the protected resource metadata (`scopes_supported`, RFC 9728) that MCP
clients read before they ask for a token.

## Define them once

`auth.ts` names the scopes with `defineScopes`. Each resource lists its actions, and each action
becomes one entry of the enum:

```ts
// auth.ts
import { defineScopes } from '@arbol-ai/nube';

export const Scope = defineScopes('notebook', {
  notes: ['read', 'write', 'delete'], // Scope.NOTES_READ is 'notebook:notes:read'
  'care-plans': ['read', 'write', 'approve'], // Scope.CARE_PLANS_APPROVE
  NOTES_READ_OWN: 'notes:read:own', // a name of its own, for a scope with a constraint
});
```

The default export of the same file, when it has one, says [who enters](authentication-and-scopes.md#map-another-issuers-claims).

The name in code is the resource and the action in UPPER_SNAKE_CASE: `care-plans` and `approve`
make `CARE_PLANS_APPROVE`. Each value is typed as its literal, so `Scope.NOTES_RAED` does not
compile, and `defineScopes` refuses a malformed or repeated scope when the module loads.

A route requires a scope with its enum key:

```ts
export default defineHandler({
  description: 'Approve a care plan.',
  permissions: [Scope.CARE_PLANS_APPROVE],
  // …
});
```

`nube prepare` registers the `Scope` that `auth.ts` exports, so `permissions` and
`conditionalScopes` take only those scopes and the ones `externalScopes` lists. A string typed by
hand, such as `'notebook:care-plan:approve'`, is a type error. A project without a `Scope` keeps
plain strings.

## Choose the actions

Start every resource with `read` and `write`, as Stripe's restricted keys do. Add a verb only for
an action that some role must be able to do without the others, or one whose risk is its own.

| Action                         | Grants                                           | Typical routes                               |
| ------------------------------ | ------------------------------------------------ | -------------------------------------------- |
| `read`                         | Listing and getting                              | `GET /v1/notes`, `GET /v1/notes/{noteId}`    |
| `write`                        | Creating and updating                            | `POST /v1/notes`, `PATCH /v1/notes/{noteId}` |
| `create`, `update`             | One half of `write`, when roles split them       | `POST /v1/notes`                             |
| `delete`                       | Deleting, kept apart because it cannot be undone | `DELETE /v1/notes/{noteId}`                  |
| `approve`, `publish`, `cancel` | A state change with its own effect               | `POST /v1/care-plans/{carePlanId}/approve`   |
| `export`, `download`           | Taking data out of the service in bulk           | `POST /v1/reports/{reportId}/export`         |
| `invite`, `assign`, `revoke`   | Changing who can do what                         | `POST /v1/members/invitations`               |
| `manage`                       | Everything about a settings-like resource        | `PUT /v1/clinic-hours`                       |

- Name the action after the business verb of the route, the same verb as its operation ID:
  `approveCarePlan` requires `care-plans:approve`.
- Scopes do not imply each other: `write` does not include `read`. A role that writes is granted both.
- A constraint narrows an action instead of adding a resource: `tasks:read:own` lets a caller read
  only the tasks assigned to them. Require both and let the handler narrow the query:
  `permissions: [Scope.TASKS_READ, Scope.TASKS_READ_OWN], scopeMatch: 'any'`, then
  `auth.hasPermission(Scope.TASKS_READ)` decides whether to filter by `auth.userId`.
- A scope grants an action on a kind of record within the caller's organization. Which record,
  such as a note shared with someone, is the handler's check, never another scope.

## A hundred scopes

A real product grows to dozens of resources. Grouped by resource, the list stays one screen and
each line reads as a sentence: members can be read, invited, updated and removed.

```ts
// auth.ts: 34 resources, 113 scopes
export const Scope = defineScopes('workspace', {
  // People and access
  members: ['read', 'invite', 'update', 'remove'],
  teams: ['read', 'create', 'update', 'delete'],
  roles: ['read', 'assign'],
  'api-keys': ['read', 'create', 'revoke'],
  'audit-logs': ['read', 'export'],
  sso: ['read', 'configure'],

  // Work
  projects: ['read', 'create', 'update', 'archive', 'delete'],
  tasks: ['read', 'create', 'update', 'assign', 'complete', 'delete'],
  comments: ['read', 'create', 'update', 'delete', 'moderate'],
  documents: ['read', 'create', 'update', 'share', 'delete'],
  files: ['read', 'upload', 'download', 'delete'],
  labels: ['read', 'manage'],
  templates: ['read', 'create', 'update', 'publish', 'delete'],
  forms: ['read', 'create', 'update', 'publish'],
  'form-responses': ['read', 'export', 'delete'],
  approvals: ['read', 'request', 'approve', 'reject'],
  'time-entries': ['read', 'create', 'update', 'approve'],
  calendars: ['read', 'write'],

  // Care
  patients: ['read', 'write'],
  'lab-results': ['read', 'write', 'release'],
  prescriptions: ['read', 'write', 'cancel'],
  'discharge-letters': ['read', 'sign'],
  usage: ['read'],

  // Integrations and automation
  webhooks: ['read', 'create', 'update', 'delete', 'test'],
  integrations: ['read', 'install', 'configure', 'uninstall'],
  automations: ['read', 'create', 'update', 'run', 'delete'],
  exports: ['read', 'create'],
  imports: ['read', 'create'],

  // Reports
  reports: ['read', 'create', 'schedule', 'share'],
  dashboards: ['read', 'create', 'update', 'delete'],
  analytics: ['read'],

  // Settings
  settings: ['read', 'update'],
  domains: ['read', 'verify', 'delete'],
  notifications: ['read', 'update'],

  // Constraints
  TASKS_READ_OWN: 'tasks:read:own',
  TIME_ENTRIES_UPDATE_OWN: 'time-entries:update:own',
});
```

The package's tests define this exact set and check that all 113 entries keep their literal
types. Routes then read like their permission: `permissions: [Scope.LAB_RESULTS_RELEASE]`.

## Give people roles

A role is a name for the scopes a kind of person needs. Say which ones your product starts with in `auth.ts`, beside
the scopes:

```ts
// auth.ts
import { defineRoles, defineScopes } from '@arbol-ai/nube';

export const Scope = defineScopes('notebook', { notes: ['read', 'write', 'delete'] });

export const roles = defineRoles({
  viewer: [Scope.NOTES_READ],
  editor: ['viewer', Scope.NOTES_WRITE], // what a viewer holds, and one more
  admin: ['notebook:*'],
});
```

A name that is neither a scope nor a role does not compile. `nube roles` then answers who may do what, from the
contracts of your routes and tools, so nobody keeps that table by hand:

```console
$ vp exec nube roles
viewer may call 2 of 4 operations
  listNotes, getNote
editor may call 3 of 4 operations
  listNotes, getNote, updateNote
admin may call 4 of 4 operations
  listNotes, getNote, updateNote, deleteNote
```

It also names each operation that no role may call and each scope that no operation asks for. `--json` gives the same to a
script or an agent.

With WorkOS, [`nube roles --workos`](workos.md#create-the-permissions-and-the-roles) compares them with what an environment has, and
`--push` creates what it lacks. With Auth0 and Clerk, create them there from that list.

In a test, a role is the list of scopes it holds: `createTestWorkos({ issuer, origin, permissions: roles.editor })`.

A page hides what a person cannot do with [`can`](web-apps.md#hide-what-a-person-cannot-do), and a handler asks
`auth.hasPermission(Scope.NOTES_WRITE)`.

### Roles live in the identity provider

`roles` is where they start. The provider holds them, gives them to people and puts their scopes in each token. The Worker
reads the `scope`, `scp` and `permissions` claims together and compares them with what a route lists. It never
learns the name of a role. In WorkOS and Auth0 a role is a set of permissions, so the scope strings above are
the permission slugs you create there. In Clerk, whose permissions name no service, `notebook:notes:read` is
[`org:notes:read`](clerk.md#set-it-up).

- **Check scopes, never role names.** A role is renamed, split or tailored for one customer without
  a deploy; `if (role === 'admin')` breaks all three. Code asks `auth.hasPermission(Scope.X)`.
- **One issuer, many services.** Each service's scopes start with its namespace, so services that
  share an issuer never collide. WorkOS keeps permissions per environment, shared by every
  application in it: `notebook:notes:read` and `laboratory:results:read` sit side by side, and
  `defineScopes('notebook', …)` is all a service needs to keep its own apart.
- **A role for one service** holds only that service's scopes and says so in its name:
  `notebook-editor`. WorkOS role slugs take lowercase letters, digits, `-` and `_`, no colons.
- **A role across services** holds scopes of several namespaces, such as `workspace-admin` with the
  notebook's and the laboratory's. A route that needs another service's scope lists it in
  `externalScopes` (below); it never asks for the other service's role.
- **Several roles** grant the union of their scopes, where the provider allows a person several
  roles (WorkOS's "Multiple roles" setting, off by default).

| Role in the provider | Holds                                                                                 |
| -------------------- | ------------------------------------------------------------------------------------- |
| `viewer`             | The read scopes, without audit logs, patients and API keys                            |
| `member`             | The viewer's, plus creating and changing tasks, comments, documents and files         |
| `clinician`          | Every patient, lab-result, prescription and discharge-letter scope                    |
| `admin`              | All 113                                                                               |
| An agent's client    | Only what its tools need, such as `workspace:tasks:read` and `workspace:tasks:create` |

### Mind the token size

The 113 scopes above make a claim of 2,942 characters. Measure the actual grant a client receives.
WorkOS limits [rendered JWT templates](https://workos.com/docs/authkit/jwt-templates) to 3,072 bytes.
[Connect grants](https://workos.com/docs/authkit/connect/token-claims) and AuthKit sessions carry
different claims. Avoid copying a whole permission catalog into custom claims.

- Give each role the scopes its holders use, not every scope of the product.
- Start with read and write for each resource; split an action out when a customer needs it.
- Keep products that share no users on separate issuers (separate WorkOS environments).
- Let an agent's client ask for the scopes of the tools it uses with the OAuth `scope` parameter.
- WorkOS's API caps a permission slug at 48 characters; `workspace:discharge-letters:sign` is 32.

### Wildcards

A route never lists a wildcard: `defineScopes` refuses an action with `*`. A person may be granted one. `laboratory:*`
admits them to every scope of the namespace, and `laboratory:results:*` to every scope of results, those that you add
later included. `*` alone grants nothing.

Give one to a role that should reach whatever the product does next, such as `admin`. Give every other role its scopes one
by one, so a new action reaches a person when someone adds it to the role. In WorkOS a wildcard is a permission with that
slug, which `nube roles --workos --push` creates. WorkOS does not expand it; Nube does.

### One record

A scope says what a caller may do in its organization. Whether it may touch one record is the
product's decision: the tenant predicate on every query, then an owner check or the provider's
resource-level check. [Check one resource](authentication-and-scopes.md#check-one-resource) shows
both.

### Allowed is not enabled

A scope answers "is this caller allowed to do it". Whether the organization has the thing at all, a plan
entitlement, a feature flag or a connected integration, is a feature, not a scope: name it in `features.ts`
and declare `requires` on the route. Do not mint a scope per plan. See
[Turn features on per organization](features.md).

## Scopes of other services

A route may require a scope another service defines, such as the directory's
`directory:members:read`. List it exactly in `externalScopes` in `nube.config.ts`; it is then a valid
`permissions` entry beside the project's own `Scope` keys. Write it as a constant in `auth.ts`
so routes import it by name too:

```ts
export const DirectoryScope = { MEMBERS_READ: 'directory:members:read' } as const;
```

## How this compares

| Product         | Example                                          | Shape                                  |
| --------------- | ------------------------------------------------ | -------------------------------------- |
| Nube            | `workspace:lab-results:release`                  | namespace, resource, action            |
| Slack           | `channels:read`, `chat:write`                    | resource, action                       |
| GitHub          | `read:org`, `repo`                               | action, resource; some coarse scopes   |
| Auth0 examples  | `read:messages`, `create:users`                  | action, resource                       |
| Shopify         | `read_products`, `write_orders`                  | action, resource, with `_`             |
| Microsoft Graph | `Files.ReadWrite.All`, `Mail.Send`               | Resource.Action, `.All` for the tenant |
| Google          | `https://www.googleapis.com/auth/drive.readonly` | a URL per API and level                |
| Stripe          | Restricted key: Invoices = Write                 | None, Read or Write per resource       |

Nube puts the resource before the action, as Slack does, so the scopes of one resource sort
together and the list reads by resource, and adds the namespace in front so services sharing an
issuer never collide. Like Stripe it starts from read and write per resource; like Microsoft Graph
it narrows with a constraint (`:own`) rather than with a new resource.
