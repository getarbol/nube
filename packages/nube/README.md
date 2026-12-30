# @arbol-ai/nube

Nube builds a typed API, authenticated MCP tools and a single-page app on one Cloudflare
Worker. Create a project with `bun create nube notebook`, run `bun install` in it, then
`bun run dev`. `vp exec nube gen` adds a route, a tool, a cron, a queue, a Workflow, a Durable Object or an email
handler, each one file that runs as it is.

Authentication is standard OAuth 2.0: set `tokens: { issuer }` in `nube.config.ts` to the
authorization server that signs your access tokens, and the Worker verifies each one
against the keys that issuer publishes. Any OAuth 2.0 or OpenID Connect provider works,
and none is bundled. For an API key or an opaque token, make `defineAuth({ apiKey })`
the default export of `auth.ts`. Each operation under `routes/` supplies OpenAPI, typed browser calls
and optional MCP tools.

Name the project's scopes once in the same file with `defineScopes`, and declare
`permissions: [Scope.NOTES_READ]` with the scopes the token must grant. Add
`mcp: 'get_note'` to expose the same route as a tool. Use `defineTool({ ... })` in
`mcp/tools/` for a standalone tool. Inspect both with `vp exec nube check --json`.
Several permissions are all required unless you specify `scopeMatch: 'any'`.

The starter links the [Nube skill](https://github.com/getarbol/nube/blob/main/.agents/skills/nube/SKILL.md)
at `skills/nube/SKILL.md` for coding agents. Browse [all skills and references](https://github.com/getarbol/nube#skills).
In another project, the package's `postinstall` links it when the package manager runs the
script. npm 11 and earlier run it; npm 12, pnpm and Bun run it once the project allows it
(`npm install-scripts approve`, `allowBuilds` in `pnpm-workspace.yaml`, Bun's
`trustedDependencies`). Set `NUBE_SKIP_SKILLS=1` to opt out, or run
`vp exec nube skills` in the project root to link it yourself. See
`skills/nube/references/activation.md` for details.

Use `bun lint` while editing: the Nube preset's rules report an error that is built and not thrown, an
unscoped tenant query and a generated description. For optional Codex and Claude Code
feedback, read `skills/nube/references/agent-hooks.md`.

[Getting started](https://github.com/getarbol/nube/blob/main/docs/getting-started.md) ·
[Guides and reference](https://github.com/getarbol/nube/blob/main/docs/README.md)
