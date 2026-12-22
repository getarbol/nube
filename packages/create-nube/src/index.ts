#!/usr/bin/env node
/**
 * `create-nube`, as `npm create nube@latest my-api`, `pnpm create nube my-api` or
 * `bun create nube my-api` runs it: `create` with the person's terminal, if there is one, and the
 * `nube` command of the release this package depends on.
 */
import { execFileSync } from 'node:child_process';
import { env } from 'node:process';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';

import { create } from './create';

/** The `nube` command of the release this package depends on. */
const NUBE_CLI = fileURLToPath(new URL('tooling/cli.js', import.meta.resolve('@arbol-ai/nube')));

// Questions only make sense in a terminal; anywhere else the arguments and the defaults decide.
const terminal = process.stdin.isTTY
  ? createInterface({ input: process.stdin, output: process.stdout })
  : undefined;
try {
  await create(process.argv.slice(2), {
    ask: terminal && ((question) => terminal.question(question)),
    // npm, pnpm and Bun name themselves in the environment of the commands they run.
    userAgent: env.npm_config_user_agent,
    nube: (args) => {
      execFileSync(process.execPath, [NUBE_CLI, ...args], { stdio: ['ignore', 'ignore', 'inherit'] });
    },
    print: (text) => console.info(text),
  });
} catch (error) {
  // `nube init` reported its own refusal; any other failure is one sentence.
  if (!(error instanceof Error && 'status' in error)) {
    console.error(`create-nube: ${error instanceof Error ? error.message : String(error)}`);
  }
  process.exitCode = 1;
} finally {
  terminal?.close();
}
