# Examples

Two Workers that use each piece of Cloudflare's platform once, in files short enough to read whole. They run on your
machine with no account:

```sh
bun install
bun run build
cd examples/shipping && bun run dev   # in one terminal
cd examples/orders && bun run dev     # in another
```

`vp dev` writes a development token to `.dev.vars` the first time, prints one line for everything that runs, and
serves Cloudflare's Local Explorer, with traces, logs, crons, Workflows and stored data, at the address it shows.

`bun run examples` builds both and follows one order through all of it: CI runs it on every pull request. Each one also runs on
Cloudflare, as [CONTRIBUTING.md](../CONTRIBUTING.md#check-your-change) says.

## I want to see

| A                                                       | In                                                                                                                                                                              | Made with                                           |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| Route that is also an MCP tool                          | [`routes/v1/orders/index.post.ts`](orders/routes/v1/orders/index.post.ts)                                                                                                       | `nube gen route POST /v1/orders --tool place_order` |
| List with pages                                         | [`routes/v1/orders/index.get.ts`](orders/routes/v1/orders/index.get.ts)                                                                                                         | `nube gen route GET /v1/orders`                     |
| Error of my own                                         | [`errors.ts`](orders/errors.ts), thrown in [`$orderId/index.get.ts`](orders/routes/v1/orders/$orderId/index.get.ts)                                                             |                                                     |
| Workflow: wait for an event, retry, never repeat a step | [`workflows/fulfil-order.ts`](orders/workflows/fulfil-order.ts)                                                                                                                 | `nube gen workflow fulfil-order`                    |
| Cron                                                    | [`crons/nightly-summary.ts`](orders/crons/nightly-summary.ts)                                                                                                                   | `nube gen cron nightly-summary '0 7 * * *'`         |
| Queue: send and consume                                 | [`workflows/fulfil-order.ts`](orders/workflows/fulfil-order.ts) sends, [`queues/notifications.ts`](orders/queues/notifications.ts) consumes                                     | `nube gen queue notifications`                      |
| Durable Object with SQLite                              | [`durable-objects/order-book.ts`](orders/durable-objects/order-book.ts)                                                                                                         | `nube gen durable-object order-book`                |
| Email received                                          | [`email/orders@example.com.ts`](orders/email/orders@example.com.ts)                                                                                                             | `nube gen email orders@example.com`                 |
| Email sent                                              | [`queues/notifications.ts`](orders/queues/notifications.ts)                                                                                                                     |                                                     |
| Signed webhook                                          | [`routes/hooks/payments.post.ts`](orders/routes/hooks/payments.post.ts)                                                                                                         |                                                     |
| Tool only agents call, with Workers AI                  | [`mcp/tools/describe-order.ts`](orders/mcp/tools/describe-order.ts)                                                                                                             | `nube gen tool describe-order`                      |
| File from R2                                            | [`$orderId/receipt.get.ts`](orders/routes/v1/orders/$orderId/receipt.get.ts)                                                                                                    |                                                     |
| Skill for agents, in the code and in R2                 | [`mcp/skills/place-order.md`](orders/mcp/skills/place-order.md), and the bucket of `mcp.skillsBucket` in [`orders/nube.config.ts`](orders/nube.config.ts)                       |                                                     |
| KV                                                      | [`routes/v1/summary/index.get.ts`](orders/routes/v1/summary/index.get.ts)                                                                                                       |                                                     |
| Analytics Engine                                        | [`routes/v1/orders/index.post.ts`](orders/routes/v1/orders/index.post.ts)                                                                                                       |                                                     |
| Call to another Worker, typed                           | [`shipping/entrypoints/quotes.ts`](shipping/entrypoints/quotes.ts), bound in [`orders/nube.config.ts`](orders/nube.config.ts) and typed in [`orders/env.d.ts`](orders/env.d.ts) |                                                     |
| Test                                                    | [`orders/tests/orders.test.ts`](orders/tests/orders.test.ts)                                                                                                                    |                                                     |

The Durable Object, the Workflow, the queue, the schedule and the address are declared nowhere else: the file is the
declaration. For a database, see [Postgres with Hyperdrive](../docs/guides/database.md); for a web app, run
`bun create nube my-app`.
