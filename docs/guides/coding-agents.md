# Coding agents

A Nube project keeps one set of instructions and one set of skills that every coding agent reads.
Both follow open standards that the Agentic AI Foundation maintains: [AGENTS.md](https://agents.md/)
for instructions and [Agent Skills](https://agentskills.io/specification) for skills.

## The files

| Path                                         | Holds                                                      | Read by                                                             |
| -------------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------- |
| `AGENTS.md`                                  | The project's instructions                                 | Codex, Cursor, GitHub Copilot, Gemini CLI, Windsurf, Zed and others |
| `CLAUDE.md`                                  | `@AGENTS.md`, and only what is for Claude Code alone       | Claude Code                                                         |
| `.agents/skills/<name>/SKILL.md`             | Each skill: the Nube link and any of the project's own     | Codex, Cursor, Gemini CLI, OpenCode and others                      |
| `.claude/skills/<name>`                      | A link to `../../.agents/skills/<name>`                    | Claude Code                                                         |
| `.claude/settings.json`, `.codex/hooks.json` | Permissions and command hooks, which no standard describes | That client                                                         |

Claude Code reads [`AGENTS.md` only when no `CLAUDE.md` applies](https://code.claude.com/docs/en/memory), and
only in recent releases, and it reads nothing under `.agents/`. The one-line import works in every release.
Keep `CLAUDE.md` a file, not a link: Claude Code does not edit through a link. On Windows, Git checks
out the skill links only with `core.symlinks` enabled.

## What goes where

- **`AGENTS.md`**: what is true of this repository alone. How a change is tested and shipped, the
  commands, what an agent may do without asking and what needs a person, where things are and the
  rules the code enforces. Keep it under 200 lines; every line is read on every task.
- **The Nube skill**: how the framework works. It is installed with the package and holds these guides in `docs/`, so
  both match the release the project runs and need no network. Link to it instead of copying it into `AGENTS.md`. Without the package,
  `npx skills add getarbol/nube --skill nube` installs it alone, as it stands on `main`.
- **A project skill**: a task the project repeats, with its steps and scripts. An agent loads it only
  when the task comes up.
- **Client settings, hooks, CI and tests**: what must hold. A rule a tool can enforce, such as a denied
  path, a required check or a forbidden call, belongs there rather than in prose.
- **Organization rules**: in each client's organization settings, not copied into every repository.
  No standard covers them across clients yet.

In a monorepo, give each package its own `AGENTS.md`; agents read the nearest one. Codex reads
`.agents/skills` and Claude Code reads `.claude/skills` from the folder it starts in up to the
repository root.

## What Nube does

- `create-nube` and `nube init` write `AGENTS.md` and a `CLAUDE.md` that imports it. `AGENTS.md` says where the installed
  pages are, where each file goes, what `nube gen` writes and the order to work in: an agent reads it on every task,
  while it opens a skill only when it thinks of it.
- Every refusal starts with the file it is about and says what to write. `nube check --json` maps each route and tool to
  its file.
- The package's installer and `vp exec nube skills` link the installed skill into
  `.agents/skills/nube` and `.claude/skills/nube`. They never replace a file or folder they did not
  make. See
  [installation](../../.agents/skills/nube/references/activation.md).
- Nube never writes client settings. The skill ships a hooks block that runs `bun lint` after each
  edit, and the contract, type and lint checks before the agent stops; copy it into `.claude/settings.json` or `.codex/hooks.json` to use it.
  See [agent hooks](../../.agents/skills/nube/references/agent-hooks.md).

## Move an existing project

1. If `CLAUDE.md` holds the instructions and `AGENTS.md` links to it, put the content in `AGENTS.md` and
   leave `@AGENTS.md` as the only line of `CLAUDE.md`.
2. Move each skill folder into `.agents/skills/` and link it from `.claude/skills/`.
3. Run `vp exec nube skills`. Delete `.codex/skills` once it holds only links into `.agents/skills`:
   Codex reads [`.agents/skills`](https://developers.openai.com/codex/skills/) itself.
