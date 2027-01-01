/**
 * Puts what this commit makes on Cloudflare, for Workers Builds to deploy from `main` and to preview from
 * every other branch: the project `create-nube` creates, and each example. `build` makes one in the temporary
 * directory, with the package of this commit; `deploy` and `preview` upload it, then check that it answers
 * there. CONTRIBUTING.md has the settings.
 */
import { strict as assert } from 'node:assert';
import { execFileSync, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';

import { callTool, checkApp, checkService, eventually, isBehindAccess } from './check-app';

/** Outside this repository, whose workspace a project of its own cannot be in. */
const DIRECTORY = join(tmpdir(), 'nube-cloud');
const ARCHIVE = join(DIRECTORY, 'nube.tgz');
const STARTER = join(DIRECTORY, 'project-nube-starter');
const EXAMPLES = join(DIRECTORY, 'examples');
/** The secrets the examples declare. Each build makes new ones, so only the check that follows it can come in. */
const SECRETS = join(DIRECTORY, 'secrets.json');

const inherit = (command: string, args: readonly string[], cwd: string): void => {
  execFileSync(command, args, { cwd, stdio: 'inherit' });
};

/** Writes a file again with each text replaced, which has to be there. */
const rewrite = (file: string, replacements: Readonly<Record<string, string>>): void => {
  let text = readFileSync(file, 'utf-8');
  for (const [from, to] of Object.entries(replacements)) {
    if (!text.includes(from)) {
      throw new Error(`${file} no longer holds ${from}.`);
    }
    text = text.replaceAll(from, to);
  }
  writeFileSync(file, text);
};

/**
 * A `workers.dev` origin, which needs no zone. Nobody signs in here, so the account's subdomain does not
 * matter.
 */
const buildOrigin = (worker: string) => `${worker}.example.workers.dev`;

const buildStarter = (): void => {
  inherit(
    'node',
    [
      resolve('packages/create-nube/dist/index.js'),
      STARTER,
      '--name',
      'project-nube-starter',
      '--yes',
      '--no-monorepo',
    ],
    resolve('.'),
  );
  const file = join(STARTER, 'package.json');
  const manifest = JSON.parse(readFileSync(file, 'utf-8'));
  manifest.dependencies['@arbol-ai/nube'] = `file:${ARCHIVE}`;
  writeFileSync(file, `${JSON.stringify(manifest, null, 2)}\n`);
  rewrite(join(STARTER, 'nube.config.ts'), {
    'nube-starter.example.com': buildOrigin('project-nube-starter'),
  });
  inherit('bun', ['install', '--ignore-scripts'], STARTER);
  inherit('bun', ['run', 'verify'], STARTER);
};

/**
 * Copies both examples, since one calls the other, under names that say in the account what they are, and
 * builds one.
 */
const buildExample = (example: string): void => {
  const unwanted = new Set(['node_modules', '.cloudflare', '.nube', '.dev.vars', 'email']);
  for (const name of ['clinic', 'payer']) {
    const copy = join(EXAMPLES, name);
    // Mail needs a zone of the account, so the address of `email/` stays out.
    cpSync(resolve('examples', name), copy, {
      recursive: true,
      filter: (source) => !unwanted.has(basename(source)),
    });
    rewrite(join(copy, 'package.json'), {
      '"@arbol-ai/nube": "workspace:*"': `"@arbol-ai/nube": "file:${ARCHIVE}"`,
    });
    rewrite(join(copy, 'nube.config.ts'), {
      'defineConfig({': `defineConfig({\n  name: 'project-nube-${name}',\n  namespace: '${name}',`,
      [`${name}.example.com`]: buildOrigin(`project-nube-${name}`),
    });
  }
  rewrite(join(EXAMPLES, 'clinic/nube.config.ts'), {
    "worker: 'payer'": "worker: 'project-nube-payer'",
    "name: 'clinic-": "name: 'nube-clinic-",
  });
  cpSync(resolve('examples/tsconfig.json'), join(EXAMPLES, 'tsconfig.json'));
  const { devDependencies } = JSON.parse(readFileSync(resolve('package.json'), 'utf-8'));
  writeFileSync(
    join(EXAMPLES, 'package.json'),
    JSON.stringify({ name: 'examples', private: true, workspaces: ['clinic', 'payer'], devDependencies }),
  );
  const secrets = {
    CLINIC_API_KEY: `clinic_${randomBytes(32).toString('hex')}`,
    PAYER_API_KEY: `payer_${randomBytes(32).toString('hex')}`,
    LAB_RESULTS_SECRET: `whsec_${randomBytes(32).toString('base64')}`,
  };
  const declared = readFileSync(join(EXAMPLES, example, 'nube.config.ts'), 'utf-8');
  const own = Object.entries(secrets).filter(([name]) => declared.includes(`${name}: bindings.secret()`));
  writeFileSync(SECRETS, JSON.stringify(Object.fromEntries(own)), { mode: 0o600 });
  inherit('bun', ['install', '--ignore-scripts'], EXAMPLES);
  inherit('bun', ['x', 'vp', 'build'], join(EXAMPLES, example));
};

/** Runs a command that ends in `cf`, which prints what it made, and answers the address it says. */
const upload = (cwd: string, command: string, args: readonly string[]): string => {
  const { status, stdout, stderr } = spawnSync(command, args, { cwd, encoding: 'utf-8' });
  // It says what it made beside its answer, on the other stream.
  const printed = `${stdout}${stderr}`;
  console.info(printed);
  if (status !== 0) {
    throw new Error(`${command} ${args.join(' ')} failed.`);
  }
  const [url] = /https:\/\/[\w.\-]+\.workers\.dev/v.exec(printed) ?? [];
  if (!url) {
    throw new Error(
      'cf named no workers.dev address: turn on the Preview URLs of the Worker in its settings.',
    );
  }
  return url;
};

const DEPLOY = ['cf', 'deploy', '--prebuilt', '--mode', 'production'];

/** One project: how it is made, uploaded and checked. */
interface CloudProject {
  build: () => void;
  deploy: () => string;
  preview: () => string;
  check: (url: string) => Promise<void>;
}

/** What an agent asks of an example, with the key of its build. */
interface AgentCheck {
  /** The API it refuses without a key. */
  path: string;
  /** The secret that holds the key. */
  key: 'CLINIC_API_KEY' | 'PAYER_API_KEY';
  tool: string;
  input: Readonly<Record<string, unknown>>;
  /** What the answer says. */
  answer: RegExp;
}

const exampleProject = (example: string, { path, key, tool, input, answer }: AgentCheck): CloudProject => {
  const cwd = join(EXAMPLES, example);
  const secrets = ['--secrets-file', SECRETS];
  return {
    build: () => buildExample(example),
    deploy: () => upload(cwd, 'bunx', [...DEPLOY, ...secrets]),
    preview: () => {
      inherit('bun', ['x', 'vp', 'build', '--mode', 'preview'], cwd);
      return upload(cwd, 'bunx', ['cf', 'previews', 'deploy', '--prebuilt', '--mode', 'preview', ...secrets]);
    },
    check: async (url) => {
      await checkService(url, path);
      const secret = (JSON.parse(readFileSync(SECRETS, 'utf-8')) as Record<string, string>)[key] ?? '';
      await eventually(async () => assert.match(await callTool(url, secret, tool, input), answer));
      console.info(`${url} answered ${tool} to an agent with an API key.`);
    },
  };
};

const PROJECTS: Readonly<Record<string, CloudProject>> = {
  starter: {
    build: buildStarter,
    deploy: () => upload(STARTER, 'bunx', DEPLOY),
    preview: () => upload(STARTER, 'bun', ['run', 'deploy:preview']),
    check: checkApp,
  },
  clinic: exampleProject('clinic', {
    path: '/v1/patients',
    key: 'CLINIC_API_KEY',
    tool: 'create_patient',
    // Invented, as everything the examples hold.
    input: {
      document: { documentType: 'CC', documentNumber: '1020304050' },
      given: ['Ana'],
      family: ['Rojas'],
      birthDate: '1990-04-02',
    },
    answer: /patient-[0-9a-z]{26}/v,
  }),
  payer: exampleProject('payer', {
    path: '/v1/authorizations',
    key: 'PAYER_API_KEY',
    tool: 'lookup_affiliation',
    input: { documentType: 'CC', documentNumber: '1020304050' },
    answer: /EPS Ejemplo/v,
  }),
};

const [command, name = ''] = process.argv.slice(2);
const project = PROJECTS[name];
if (!project || (command !== 'build' && command !== 'deploy' && command !== 'preview')) {
  throw new Error(
    `Use bun scripts/cloud.ts build, deploy or preview, and ${Object.keys(PROJECTS).join(', ')}.`,
  );
}
if (command === 'build') {
  rmSync(DIRECTORY, { recursive: true, force: true });
  mkdirSync(DIRECTORY, { recursive: true });
  inherit('bun', ['pm', 'pack', '--quiet', '--filename', ARCHIVE], resolve('packages/nube'));
  project.build();
} else {
  const url = project[command]();
  // Only the team opens a Preview of an account that keeps them behind Access. What `main` deploys is always checked.
  if (command === 'preview' && (await isBehindAccess(url))) {
    console.info(
      `${url} was deployed and asks to sign in with Cloudflare Access, so nothing else was checked there.`,
    );
  } else {
    await project.check(url);
  }
}
