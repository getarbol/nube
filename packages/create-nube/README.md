# create-nube

```sh
bun create nube acme
cd acme
bun install
bun run dev
```

You get a Bun and Vite+ workspace with one app in `apps/acme`: a protected list, its MCP tool and a TanStack Router app.
Inside a workspace, `bun create nube apps/laboratory` adds an app to it.

`--no-web` and `--no-mcp` leave those out, and `--no-monorepo` creates one project on its own. In a terminal it asks
what to include; `--yes` takes the defaults. `pnpm create nube acme` and `npm create nube@latest acme` create the same
for theirs, and npm takes options after `--`. The destination must be a new directory.

`--payer` makes [an integration with a payer](https://github.com/getarbol/nube/blob/main/docs/guides/provider-integrations.md#start): whether
it covers a person, and with `--authorizations` what it authorized. It marks the three things that are left to write.

Configure [the token issuer and the local server](https://github.com/getarbol/nube/blob/main/docs/getting-started.md)
before deploying. The starter links the framework's skill, which holds its guides. Browse
[all skills and references](https://github.com/getarbol/nube#skills).
