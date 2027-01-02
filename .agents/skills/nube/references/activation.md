# Installation and activation

## Which skill is this?

This is the **coding skill** distributed by `@arbol-ai/nube`. A Worker can separately
publish **runtime skills** over MCP. Installing the framework should never publish project
instructions to remote agents.

| Situation | Action | Observable result |
| --- | --- | --- |
| New project | Scaffold with `bun create nube` (`pnpm create nube` and `npm create nube@latest` work too) or `nube init --package-manager <name>`, then install with that package manager | The starter creates relative links and installing the dependency resolves them |
| Existing project | Install the direct dependency locally and allow the reviewed package's install script where the package manager asks | `postinstall` links the installed skill for the project |
| Upgrade | Update the dependency and lockfile together. Follow the link and read the new skill | References move with the installed release |
| Skill without the package | `npx skills add getarbol/nube --skill nube` | The [skills CLI](https://github.com/vercel-labs/skills) installs the skill as it stands on `main`, which may differ from an installed release |
| Disable local discovery | Set `NUBE_SKIP_SKILLS=1` during installation and remove only verified Nube links when requested | The installed guide remains available by path. Runtime MCP is unaffected |

Look under `node_modules/@arbol-ai/nube/skills/nube/` for `SKILL.md` and `references/`.
Verify `.agents/skills/nube` and `.claude/skills/nube` resolve to that directory. Respect hand-written directories. The CLI refuses conflicting paths.
Use the local binary. An unqualified package download for `nube` can select another package.

## How automatic linking works

Nube ships a `postinstall` that links its own versioned guide at the two paths above. Codex, Cursor and Gemini CLI read
[project skills](https://developers.openai.com/codex/skills/) in `.agents/skills`; Claude Code reads
only `.claude/skills`. The installer enables no agent command hooks. See
[coding agents](https://github.com/getarbol/nube/blob/main/docs/guides/coding-agents.md) for the files
a project keeps for them.

The Nube installer checks the local package path and direct dependency or explicit
script permission. It skips CI and global installs. It leaves custom skills intact and
does not edit Git configuration, trust settings, lifecycle commands or the lockfile.
Scaffolding creates initial links independently. In a workspace, install from the owning
package directory and check where the scoped dependency resolves.

### Bun, pnpm and npm

npm 11 and earlier run a dependency's install script. npm 12, pnpm and Bun run it only once the
project allows it: npm 12, Bun and pnpm 10 skip it with a notice, and pnpm 11 and later stop the
install until the project allows or denies each script. Allow only the packages you reviewed:

| Package manager | Allow the Nube script |
| --- | --- |
| npm 12 | `npm install-scripts approve @arbol-ai/nube` |
| pnpm | `'@arbol-ai/nube': true` under `allowBuilds` in `pnpm-workspace.yaml`. A starter created with pnpm has it, beside `workerd` |
| Bun | `"trustedDependencies": ["@arbol-ai/nube"]` in `package.json`. An explicit list replaces [Bun's built-in defaults](https://bun.com/docs/pm/lifecycle); keep the other reviewed entries the project needs |

The starter links the skill when it is created, so it needs none of them to find the skill; the
script restores a link a later install finds missing. Install declared dependencies with the
project's package manager. For new ones, pin the releases you reviewed. The [web guide](web.md)
lists the UI peers. Keep a headless Worker free of browser packages.

### Recovery

A first add can run before the dependency appears in the manifest. Nube recognizes a named
or version-pinned `allowScripts` approval in npm. Otherwise, declare the dependency first or
run the manual command below. Avoid globally enabling dependency scripts.

`--ignore-scripts`, a skipped script and a previously installed dependency can all leave links
absent. From the local project root, inspect existing links and run only the missing installer;
without a global vp, run `node_modules/.bin/nube skills`.

```sh
ls -l .agents/skills/nube .claude/skills/nube
vp exec nube skills
```

## Switch features deliberately

| Capability | Enable | Disable or limit |
| --- | --- | --- |
| MCP | Set `mcp: true` on the intended route and have the issuer issue tokens for `<origin>/mcp` | Omit the exposure for one route. To retire a server, check standalone tools and MCP Markdown too |
| Browser | Start with the web template. An `index.html` at the project root makes the project a web app | `--no-web` for a new headless service. Preserve existing client routes until their consumers move |
| [An integration with a payer](integrations.md#an-integration-with-a-payer) | `--payer` for a new project, with `--authorizations` when it lists them | It adds nothing to a project made without it |
| Local development token | Use the starter's loopback-only development facility when appropriate | `tokens: { development: false }` for real admission. Never ship a development bearer |
| Token verification | Set `tokens: { issuer }` in `nube.config.ts`. Give `auth.ts` a default export, `defineAuth`, to map an issuer's own claims or to admit another credential | Without an issuer or an `apiKey`, only the local development token admits a caller. Scopes remain enforced |
| Vite Plus hook | Install after reviewing the tracked hook, then inspect `vp hooks status` | `vp hooks disable` changes this checkout's dispatcher. Use only for an authorized removal and preserve other guards |
| [Agent lint hooks](agent-hooks.md) | Review the packaged block and copy it into `.claude/settings.json` or `.codex/hooks.json`, then trust it in each client | Delete the two groups from the settings file. `bun lint` stays available |
| Framework diagnostics | Default `observability` in `nube.config.ts` | `observability: { enabled: false }` drops Nube's lines with the Worker's other logs and traces |
| Preview consumers | Declare isolated bindings and triggers for the named build | Exclude schedules, live email, paid providers and production queues from Previews |

## Inspect a project and its links

The [inspection script](../scripts/inspect-project.mjs) reads installed versions, a fixed
list of task names, source folders, hook file mode and link targets. It never imports
the application or reads credentials. A link marked `inspect` may be broken, point to
another release or be hand-written. Examine it before deciding whether to change it.
An executable file alone cannot prove Git will dispatch it. Check `vp hooks status`.

To change this skill itself, use the `nube-contributing` skill in the framework repository.
