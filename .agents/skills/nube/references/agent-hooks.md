# Lint a change while an agent works

Run `bun lint` in the Worker directory. The project's `bunfig.toml` holds its rules, Bun's and Nube's, and each message says what to write instead.
Every rule is an error, and an error sets a non-zero exit code.

The `nube/*` rules report an `errors.X()` that is not thrown (`throw-error`, error), an answer of `access` that
nothing awaits (`await-access`, error), a query of a table with an `organizationId` column that never filters on it (`tenant-filter`, error), a tenant
predicate that reads `input.organizationId` instead of `auth.organizationId` (`tenant-input`,
error) and the description `nube gen` writes, left in place (`no-generated-description`,
error). `no-legacy-syntax`, `no-legacy-api` and `no-unknown-cast` report what newer JavaScript replaced, and a type forced
through `unknown`. The tenant rules read Drizzle's fluent and relational queries; a join, raw SQL, a wrapper
or a dynamic table needs a person. The
[lint guide](https://github.com/getarbol/nube/blob/main/docs/guides/lint-and-format.md#the-guardrails)
lists every guardrail, how the tenant tables are found (`settings: { nube: { tenantTables } }`)
and which files are left out.

## Decide whether the change solves the request

Suppose the request is “let an agent read one note”. Before editing, identify the
existing HTTP route, the organization on the verified principal, the read grant and
the failure that hides an inaccessible note. After editing, compare the result.

| Question | Evidence |
| --- | --- |
| Can the intended agent find it? | The tool inventory contains `get_note` once, with the existing operation ID and a read effect. |
| Did access change? | Inspect the grants, all/any policy, caller kinds and resource check. Compare HTTP and MCP. |
| Can a caller choose the tenant? | The query uses `auth.organizationId` and `input.noteId`. A missing or foreign note returns the same declared error. |
| What actually ran? | Report the lint result and contract diff. Claim a live result only after a permitted invocation. |

Lint finds structural mistakes. It cannot infer intent, verify consent, prove tenant
isolation or decide whether a permission change was authorized. Use the
[operation brief](../assets/operation.md) to record the evidence, `vp exec nube check --json`
for the generated contract and `vp run verify` for types, lint, format and the build.

## Run lint from the agent's hooks

The skill ships a [hooks block](../hooks/agents.json) that runs `bun lint --quiet` after each
edit (`PostToolUse` on `apply_patch`, `Edit`, `Write` or `MultiEdit`). Before the agent stops (`Stop`) it runs
`nube check`, `tsc` and the lint, which also catches edits made through the shell and what only types show, such as a
handler that answers a field its output does not declare. `--quiet` reports errors only. On an error the command prints the findings to stderr and exits with code 2, which
[Claude Code](https://code.claude.com/docs/en/hooks) hands back to the agent.
[Codex](https://developers.openai.com/codex/hooks/) also reads stderr on exit 2. At
`PostToolUse` the edit has already happened. At `Stop` the reason asks the agent to continue.
The `Stop` command lets the turn end when it is already continuing because of this hook (`stop_hook_active`), so it
asks for one correction at most.

Enable it only when requested. Copy the `hooks` object into `.claude/settings.json` for Claude
Code, or into `.codex/hooks.json` for [Codex](https://developers.openai.com/codex/hooks/), merging
it with any hooks already there, and review the diff before sharing project settings. Each client
asks you to trust project hooks: inspect `/hooks` and accept the commands. The hooks run in the
agent's working directory, so start the agent in the Worker directory, or add `cd` to each command
in a monorepo. They need a POSIX shell and `vp` on the `PATH`.

To turn them off, delete the two groups from the settings file. `vp hooks status` belongs to Vite
Plus and Git. The starter's [pre-commit hook](../hooks/pre-commit) runs `vp staged`
independently of these agent events.
