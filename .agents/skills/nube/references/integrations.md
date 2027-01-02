# Integration boundaries

To build the Worker itself, follow [Build a provider integration](https://github.com/getarbol/nube/blob/main/docs/guides/provider-integrations.md).

Separate the credential presented to the Worker, the organization's decision to connect and
the credential used upstream. Each answers a different question. Identify who grants access,
where revocation takes effect and whether an individual must consent to this specific request.

## Choose a model

| What the upstream requires | Who handles it | What the operation checks |
| --- | --- | --- |
| Organization account with login | Enrollment UI obtains consent. Provider proves the login. The enrollment service stores it in its credential store. | Live caller permission, organization connection, correct account and usable provider session |
| Registry with no login | Enrollment service records and revokes explicit authorization. | Caller permission, current institutional approval and any individual consent required by policy |
| OAuth grant for an external service | The authorized client handles the redirect, token lifecycle and revocation. | Tenant, resource, audience, granted scope and grant state |
| Service acting on its own behalf | Confidential caller obtains its own token with client credentials. | Verified service, its client, tenant and scopes. No implied human action |

## One integration per organization and product

In this example an enrollment service owns installation. The product owns the data
and enforces access on every call. Adapt the policy to the integration's requirements.

- The enrollment service records one installation per organization and product in the
  store it owns, and deletes it on uninstall. Key it by the verified organization ID and
  the stable product slug. Never accept an installation of another product or organization
  as equivalent.
- In `context.ts`, after admission, call a named `getIntegration` in `lib/integration.ts`.
  Ask the enrollment service for the installation of the verified organization and
  product. Check the returned identity and ownership. Map absence to the
  product's documented denial, preserve an outage of that service as a failure and keep
  lookup permissions separate from connection management.
- **Connected account.** The product alone verifies a login using
  `verifyLogin`. Read the stored credential only when needed. Bind sessions to the
  installation ID. Reconnecting the same account closes its previous session. Prevent a
  different account from inheriting sessions, ledgers or stored reports. Use a positive cache
  only where the agreed revocation window allows it. Scope keys and invalidate on connection
  changes.
- **Registry without login.** Skip the stored credential and `verifyLogin`. Check the
  installation live before reading even a stored report. It stays active until the organization
  uninstalls it. The caller confirms the person's consent
  on every lookup. Document the limit when the existing HTTP input cannot prove consent.
- **Optional policy for a sensitive lookup.** Allow users and services. When the product
  requires a dedicated credential, check `authority.surface` and `principal.actorKind`,
  and require a service's token to carry exactly one of the
  product's scopes in `authority.scopes`. Verify it with
  `auth.hasPermission(Scope.REPORTS_READ)`. A user's token may carry other scopes.
  The issuer decides which clients may hold the scope: a caller cannot widen its own token.

## OAuth and tools

Use the existing SDK for the target protocol. For browser authorization use authorization
code with PKCE, an exact registered redirect, one-time state bound to the initiating tenant
and session, and a constrained return destination. Keep client secrets and refresh tokens
server-side. Protect scopes and audience. See [OAuth security guidance](https://www.rfc-editor.org/rfc/rfc9700.html).

For an **external MCP server**, use `createMcpOAuth` from
`@arbol-ai/nube/mcp/oauth` with the optional `@modelcontextprotocol/client` dependency.
Use `authorize`, `complete` and `accessToken`. Give both `authorize` and `complete` the verified actor
as `initiator`: `redirectUrl` is a page of the web app, which sends its query to the API with the
person's token, never a route of the Worker. No cookie is needed, and the API reads none. Restrict
outbound destinations including discovered endpoints and redirects. Encrypt tenant-scoped storage with
`encrypt`, consume pending state atomically and serialize refresh across isolates. Disconnect must wait
for an in-flight refresh before deleting the grant. Distinguish `AUTHORIZATION_REQUIRED` from
`SERVER_UNAVAILABLE`.

For a Worker **serving MCP**, opt in only for intended tools, with the same permission and
business failures as the route, and keep secrets, private imports and login operations out of
discovery. [MCP and AI](agents.md#turn-mcp-on-verify-it-and-retire-it-safely) covers the issuer and
the `<origin>/mcp` audience; the Worker keeps no client secret for this.

## Calling another service

Another Worker is reached over a Service Binding's `fetch`, with the caller's verified token
(`authority.token`) as its bearer. The receiving owner verifies the caller again against its
own issuer and audience; a binding carries no authority of its own. A proxy in front of an owner
forwards the original bearer. Never substitute a general service key or trust caller-supplied
tenant headers. Moving a route behind a proxy preserves its public path, operation ID, error
mapping, correlation and retry behavior. Before removing an entrypoint or binding, inventory its
callers and record the cutover order, backups and rollback across owners. Reconcile revocations
before traffic resumes.

## A website with no API, and the accounts connected at it

- `portalSession` of `@arbol-ai/nube/portal` holds the session with a website: cookies, forms, redirects, limits. Never write
  a cookie jar, a redirect loop or a bounded read of your own. It answers a redirect instead of following it: check where a
  sign-in lands. It never repeats a form, and neither do you.
- `workosLogins` of `@arbol-ai/nube/workos` reads which accounts an organization connected and their logins, when WorkOS holds
  them; `workosConnections` does for a provider with no login. Never read the Vault or the resources by hand.
- `verifyLogin` takes a password, so its contract says `credentials: ['session']`: a person at your own screen, never an
  application they allowed, a machine or an API key.

The [provider integration guide](https://github.com/getarbol/nube/blob/main/docs/guides/provider-integrations.md#a-website-without-an-api)
shows them together.

## An integration with a payer

Make a new one with `bun create nube <name> --payer`, never as a copy of another integration. Only three files are left to write:
`lib/portal.ts`, how it enters the portal; `lib/answers.ts`, which word of the portal goes in each field; and
`tests/examples.ts`, its invented examples. `verify` names each one that still has its `TODO`. Leave the route, `tests/support/` and
`tests/integration.test.ts` as they came: every integration shares them. Read the project's `AGENTS.md` before you write, and count
its calls with [`autumnMeter`](https://github.com/getarbol/nube/blob/main/docs/guides/metering.md#autumn) or a `meter.ts` of your own.

## A read-only integration without a database

Most integrations store nothing: each call reads the provider and answers. They keep the same
contract as any route: the provider's id as a schema, `object` on each item, `ListQuery` and `List`
with `sliceList` over a bounded answer or [the provider's own page](https://github.com/getarbol/nube/blob/main/docs/guides/provider-integrations.md#a-provider-that-pages-itself), and one `createFetch` from `@arbol-ai/nube/fetch`, which bounds each
call, checks its answer against a schema and answers `UPSTREAM_TIMEOUT` or `UPSTREAM_UNAVAILABLE` for anything
but a complete one. Project the answer field by field. The organization's
credential comes from its installation, never from one key every organization shares. The
[provider integration guide](https://github.com/getarbol/nube/blob/main/docs/guides/provider-integrations.md#a-quick-integration-without-a-database)
has the full example. One that answers for a payer also passes `verifyIntegration`, [the tests that every one of them
shares](testing.md#test-an-integration-with-a-payer).
