/**
 * The project `create-nube` creates with the package of this commit, in the temporary directory, for Workers Builds to deploy and to
 * preview: what a person gets, on Cloudflare. `build` creates it and runs its `verify`; `deploy` and `preview` upload it as
 * its README says, then check that it answers. CONTRIBUTING.md has the settings.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { checkApp } from './check-app';

/** The Worker's name in the dashboard, which Workers Builds requires the project to have. */
const NAME = 'nube-starter';
/** Outside this repository, whose workspace a project of its own cannot be in. */
const DIRECTORY = join(tmpdir(), NAME);

const inherit = (command: string, args: readonly string[], cwd = DIRECTORY): void => {
  execFileSync(command, args, { cwd, stdio: 'inherit' });
};

const build = (): void => {
  rmSync(DIRECTORY, { recursive: true, force: true });
  const archive = `${DIRECTORY}.tgz`;
  inherit('bun', ['pm', 'pack', '--quiet', '--filename', archive], resolve('packages/nube'));
  inherit(
    'node',
    [resolve('packages/create-nube/dist/index.js'), DIRECTORY, '--name', NAME, '--yes', '--no-monorepo'],
    resolve('.')
  );
  const file = join(DIRECTORY, 'package.json');
  const manifest = JSON.parse(readFileSync(file, 'utf-8'));
  manifest.dependencies['@arbol-ai/nube'] = `file:${archive}`;
  writeFileSync(file, `${JSON.stringify(manifest, null, 2)}\n`);
  // A workers.dev origin, which needs no zone. Nobody signs in here, so the account's subdomain does not matter.
  const config = join(DIRECTORY, 'nube.config.ts');
  const text = readFileSync(config, 'utf-8');
  writeFileSync(config, text.replace(`${NAME}.example.com`, `${NAME}.example.workers.dev`));
  inherit('bun', ['install', '--ignore-scripts']);
  inherit('bun', ['run', 'verify']);
};

/** Runs a command of the starter that ends in `cf`, which prints what it made, and checks the Worker at the address it says. */
const upload = async (command: string, ...args: string[]): Promise<void> => {
  const printed = execFileSync(command, args, {
    cwd: DIRECTORY,
    encoding: 'utf-8',
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  console.info(printed);
  const [url] = /https:\/\/[\w.-]+\.workers\.dev/.exec(printed) ?? [];
  if (!url) {
    throw new Error(
      'cf named no workers.dev address: turn on the Preview URLs of the Worker in its settings.'
    );
  }
  await checkApp(url);
};

const COMMANDS = new Map<string | undefined, () => void | Promise<void>>([
  ['build', build],
  ['deploy', async () => await upload('bunx', 'cf', 'deploy', '--prebuilt', '--mode', 'production')],
  ['preview', async () => await upload('bun', 'run', 'deploy:preview')],
]);

const command = COMMANDS.get(process.argv[2]);
if (!command) {
  throw new Error('Use bun scripts/starter.ts build, deploy or preview.');
}
await command();
