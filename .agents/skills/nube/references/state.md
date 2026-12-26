# State and background work

Choose storage by what must hold, as
[this table](https://github.com/getarbol/nube/blob/main/docs/guides/bindings.md#choose-where-data-lives) has it: a
relational database for tenant-wide queries, constraints and transactions, a Durable Object for one coordination key or
ordered state machine. KV and a cache are unsuitable for a revocation check that must take effect on the next request.

## Wire a SQLite Durable Object

A class is the default export of a kebab-case file directly under `durable-objects/`, exported
under the PascalCase of its name; `NubeTasks` is reserved. The file is
the declaration: `durable-objects/imports.ts` is exported over SQLite and bound as `env.IMPORTS`, its stub typed by the
class. State `exports` and `env` in `nube.config.ts` only for another name, a rename or a deletion.
The [Durable Objects guide](https://github.com/getarbol/nube/blob/main/docs/guides/durable-objects.md) walks through a class, its binding, rows read back
through a schema and a rename.

- Name an object after the verified tenant, `env.IMPORTS.getByName(auth.organizationId)`, after
  authorizing the operation. For a finer partition, encode the tenant and canonical entity ID
  unambiguously, and validate the ID at the calling boundary. A duplicate that a unique constraint
  refuses tells you the ID exists; it proves nothing about whether an external import finished.
- Make transitions atomic with constraints or a storage transaction. Async I/O can let
  requests interleave. Persist a pending intent before a provider call, then record its
  result or reconcile uncertainty. Design restart, expiry and recovery before shipping.
- Use parameterized SQL and validate persisted data on read. Migrate schemas deliberately.
  Preserve the class export, namespace, storage type and object naming scheme across
  refactors. Removing a binding and deleting stored objects have very different consequences.
  Before changing a class, inventory consumers and review a compatible migration, backup
  and rollback. See [Cloudflare class exports](https://developers.cloudflare.com/durable-objects/reference/durable-objects-migrations/).
- Keep internal import and administrative capabilities off public routes. A stub method
  called through a binding needs its own boundary review. Do not infer tenant authority
  from an unverified message.

## Database and asynchronous work

Scope reads, writes, joins, unique constraints and foreign keys to the organization.
Nube checks some common query shapes. Review aliases, dynamic filters and raw SQL yourself.
For Postgres, use Drizzle with `pg` on a Hyperdrive binding, connected on the first query, as the
[database guide](https://github.com/getarbol/nube/blob/main/docs/guides/database.md) shows. Give each environment its own Hyperdrive configuration and Neon branch, so a
Preview never reaches production's data. Write with `db.transaction`, keep it short and keep outbound calls
outside it. Migrate each branch with drizzle-kit.
D1 has its own batch and consistency semantics.

Use `waitUntil` for bounded best-effort work. A queue or Workflow can own work that must
survive the request. Specify the durable ID, tenant, actor, attempt policy, terminal states
and recovery path. Assume redelivery. Never use a retry to discover whether an uncertain
external write succeeded. Keep receipts and billable amounts durable and deduplicated.

An operation that declares `task` answers an MCP task or, to `Prefer: respond-async`, a `202`
with the task; the `NUBE_TASKS` Durable Object keeps it, readable only by the organization
and actor that started it. Without that binding, and the `NubeTasks` export it reaches, every call
answers once its work is done. Reading or subscribing never starts the work again. Work already kept
as receipts of your own answers the receipt's state as the operation's output. See the
[MCP guide](https://github.com/getarbol/nube/blob/main/docs/guides/mcp.md#answer-a-task).
