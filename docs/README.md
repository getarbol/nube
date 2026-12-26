# Nube 2

Build a Cloudflare Worker that serves your API, its MCP tools and a single-page web app.
[Create a project](getting-started.md) and follow one request through the
[architecture](architecture.md). One package holds everything:
[import only the entries you use](reference/exports.md#entries).

New here? [Build a feature API first](guides/api-first.md) takes one route from its contract to HTTP, MCP and a page, and
[the examples](../examples/README.md) show each piece of Cloudflare in a file short enough to read whole.

## Build a feature

1. Set the [issuer of your access tokens](guides/authentication-and-scopes.md),
   [design the scopes](guides/scopes.md) each operation requires and
   [connect your identity provider](guides/identity-providers.md): [WorkOS](guides/workos.md),
   [Auth0](guides/auth0.md), [Clerk](guides/clerk.md) or any other. Turn
   [features on per organization](guides/features.md) when a route needs a plan, flag or connected
   integration, and [decide access to one resource](guides/access.md) when a scope is not enough.
2. [Choose where data lives](guides/bindings.md#choose-where-data-lives), such as
   [Postgres through Hyperdrive and Drizzle](guides/database.md), declare its
   [schemas](guides/schemas-and-validation.md) and give each record a [prefixed id](guides/ids.md).
3. Declare a [route](../.agents/skills/nube/references/routes.md) in the
   [house style](../.agents/skills/nube/references/conventions.md), its [failures](../.agents/skills/nube/references/operations.md) and any
   [shared context](../.agents/skills/nube/references/routes.md#choose-the-narrowest-place-to-load-data).
4. Consume the generated client from the [web app](guides/web-apps.md) or offer the
   operation as an [MCP tool](guides/mcp.md). [Allow another browser origin](guides/cors.md) or
   [receive webhooks](guides/webhooks.md) when you need to.
5. [Check and deploy](../.agents/skills/nube/references/delivery.md) the Worker.
   [Verify it in isolation](guides/staging.md) with a real issuer and synthetic records.

## Operate the Worker

- [Project structure](../.agents/skills/nube/references/project.md), [writing code](../.agents/skills/nube/references/code.md),
  [format and lint](guides/lint-and-format.md), [Vite Plus tests](../.agents/skills/nube/references/testing.md)
- [Bindings](guides/bindings.md), [the database](guides/database.md),
  [Durable Objects](guides/durable-objects.md), [background work](guides/background-work.md)
- [Every app in one repository](guides/monorepo.md), with Bun and Vite+
- [Worker composition](guides/worker-composition.md), [other Workers](guides/bindings.md#other-workers)
- [Observability](guides/observability.md), [capture](guides/capture.md), [metering](guides/metering.md)
- [Call a service that is not yours](guides/calling-services.md), and
  [build a provider integration](guides/provider-integrations.md), also over a website with no API
- [Keep a customer's credential](guides/encryption.md) in your own database, encrypted
- [Health data](guides/fhir.md): HL7 FHIR, with its amounts, units, results, codes and diagnoses
- [Ask a payer](guides/payers.md): whether it covers a person, and what it authorized, in one shape for every payer
- [Exchange records with other systems](guides/interoperability.md): one record, written as each country asks for it
- [Files](guides/files.md) a route takes and answers, and links to the private ones of an R2 bucket
- [Move a service from Maximus](guides/from-maximus.md), one at a time
- [Coding agents](guides/coding-agents.md): `AGENTS.md`, skills and where each rule belongs

## Reference

[Concepts](architecture.md#concepts) · [CLI](reference/cli.md) · [Configuration](reference/configuration.md) ·
[Operations](reference/operations.md) · [Wire formats](reference/wire-formats.md) ·
[Standard errors](reference/standard-errors.md) · [Exports](reference/exports.md)
