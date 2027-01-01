# Security review by boundary

Start with one operation. Identify the protected resource, who can act on it, the channel,
the data leaving each boundary and the first irreversible effect. Record the control and the
evidence for each decision. A lint rule or a role name alone proves little about tenant scope.

## Admission

- Require the operation's least privilege for every transport. Review declared actor kinds,
  credential type, client restrictions, conditional fields, resource checks and consent.
  Prefer a refusal when authorization evidence is missing. See the
  [OWASP authorization guidance](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html).
- Match issuer, audience and environment. The issuer URL and a client ID are public and
  grant nothing. Keep client secrets, and any key an `apiKey` checks with its issuer, in Worker secrets.
  Never forward an MCP bearer to an unrelated API.
  A service calling a separate resource needs an appropriate downstream credential.
  Follow [MCP security guidance](https://modelcontextprotocol.io/specification/latest/basic/security_best_practices)
  and [OAuth security guidance](https://www.rfc-editor.org/rfc/rfc9700.html).
- Verify raw webhooks before parsing business fields. Use the provider's supported verifier,
  preserve signed bytes and enforce replay protection. Check upgrade and callback routes
  independently. They do not automatically inherit folder admission.

## Data and effects

- Confirm the tenant of every linked object, join, nested write, cache entry, storage prefix,
  unique key, receipt, subscription and replay. Restrict writable fields explicitly.
  Check direct HTTP requests as well as button visibility and tool discovery.
- Bound input, output, query complexity, uploads, streaming duration, tool iterations,
  concurrency and retries. Set cost limits before contacting external providers. Reject
  arbitrary destinations. Validate any redirect target and keep secrets on the intended origin.
- For a web app, state the response headers in `public/_headers` and keep its content
  security policy as narrow as the starter's: the build admits a script written in `index.html` by its
  hash, so none needs `'unsafe-inline'`. Cloudflare applies that file to asset
  responses only. A `VITE_` variable ships in the bundle: never put a secret in one.
- Redact tokens, sensitive identifiers, cookies, payloads and query strings in both Worker
  logs and platform diagnostics. Check that failed validation cannot echo a submitted secret.
  `errorMessages: 'logged'` in `nube.config.ts` puts personal data in the Worker's logs: turn it on only when whoever answers
  for the data has decided it, and first in an environment without real patients.
  Use [HTTP problem details](https://www.rfc-editor.org/rfc/rfc9457.html) and the
  [OWASP error handling guidance](https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html).
- For an ambiguous write, preserve a tenant-scoped receipt. Ensure retry or replay cannot
  apply the effect twice. Recheck authority before delayed work and before returning stored
  results. Confirm uninstall or revocation behavior against any caches.

## Before describing a change as verified

| Static evidence | Separate runtime evidence when authorized |
| --- | --- |
| Generated permission set and any/all policy | A caller with only one of two required grants is refused |
| Tenant predicates, composite keys and cache partition | A second synthetic tenant cannot see the first tenant's object |
| Tool declarations, schemas and generated transport | An authorized client discovers the intended tool and a denied call cannot reach its effect |
| Preview bindings and deployment diff | Preview traffic reaches only approved isolated stores and providers |
| Error projections and telemetry allowlist | Refusals and exceptions disclose no sensitive values |

When runtime verification is disallowed, report the remaining uncertainty plainly. Do not
relax policy to make an example work or introduce a reviewer bypass.
