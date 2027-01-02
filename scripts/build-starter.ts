/**
 * Checks the package being released as whoever installs it: its exports and declarations, then what
 * `create-nube` creates against it, a workspace with an app and one that joined it, and a project on its own,
 * with its Worker, browser, generated contracts, the routes `nube gen` writes and what it costs when it
 * grows. `--keep` leaves them all.
 */
import { strict as assert } from 'node:assert';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  globSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

import { checkApp, checkService } from './check-app';
import { checkGrowth } from './check-growth';
import { checkAuthorizations, checkInsurer } from './check-insurer';
import { checkStarterGreetings } from './starter-greetings';

const directory = mkdtempSync(join(tmpdir(), 'nube-build-'));
const workspace = join(directory, 'workspace');
const cwd = join(directory, 'starter');
try {
  const source = resolve('packages/nube');
  const archive = join(directory, 'nube.tgz');
  execFileSync('bun', ['pm', 'pack', '--filename', archive], { cwd: source, stdio: 'pipe' });
  // Every entry resolves to its code and its types, for a bundler and for Node.
  execFileSync(resolve('node_modules/.bin/publint'), ['--strict', archive], { stdio: 'inherit' });
  execFileSync(resolve('node_modules/.bin/attw'), [archive, '--profile', 'esm-only', '--quiet'], {
    stdio: 'inherit',
  });
  // Install the two release candidates together so the creator also loads the packed framework.
  const creator = join(directory, 'create-nube.tgz');
  execFileSync('bun', ['pm', 'pack', '--filename', creator], {
    cwd: resolve('packages/create-nube'),
    stdio: 'pipe',
  });
  const installer = join(directory, 'installer');
  mkdirSync(installer);
  writeFileSync(
    join(installer, 'package.json'),
    JSON.stringify({
      private: true,
      dependencies: { 'create-nube': `file:${creator}`, '@arbol-ai/nube': `file:${archive}` },
      overrides: { '@arbol-ai/nube': `file:${archive}` },
    }),
  );
  execFileSync('bun', ['install'], { cwd: installer, stdio: 'inherit' });
  /** Creates a project as a person does, with Nube from the archive. */
  const create = (target: string, manifests: readonly string[], ...flags: string[]) => {
    execFileSync('bun', ['create', 'nube', target, '--yes', ...flags], { cwd: installer, stdio: 'inherit' });
    for (const folder of manifests) {
      const file = join(folder, 'package.json');
      const manifest = JSON.parse(readFileSync(file, 'utf-8'));
      const field = manifest.workspaces ? 'devDependencies' : 'dependencies';
      manifest[field]['@arbol-ai/nube'] = `file:${archive}`;
      writeFileSync(file, `${JSON.stringify(manifest, null, 2)}\n`);
    }
  };
  const developmentToken = 'a-developer-is-somebody-under-vp-dev-alone';
  const env = { ...process.env, VITE_DEVELOPMENT_TOKEN: developmentToken };
  const verify = (project: string) => {
    execFileSync('bun', ['install', '--ignore-scripts'], { cwd: project, stdio: 'inherit' });
    execFileSync('bun', ['run', 'verify'], { cwd: project, stdio: 'inherit', env });
  };
  create(workspace, [workspace, join(workspace, 'apps/workspace')]);
  execFileSync('bun', ['install'], { cwd: workspace, stdio: 'inherit' });
  const checkAtRoot = () =>
    spawnSync('bun', ['x', 'nube', 'check', '--mode', 'preview', '--json'], {
      cwd: workspace,
      encoding: 'utf-8',
    });
  const misplaced = checkAtRoot();
  assert.equal(misplaced.status, 1);
  const refusal = JSON.parse(misplaced.stdout);
  assert.equal(refusal.code, 'APP_REQUIRED');
  assert.equal(refusal.file, 'apps/workspace/nube.config.ts');
  assert.deepEqual(refusal.commands, [
    ['bunx', 'nube', 'check', 'apps/workspace', '--mode', 'preview', '--json'],
  ]);
  const [[executable, ...checkArgs]] = refusal.commands;
  const fixed = execFileSync(executable, checkArgs, { cwd: workspace, encoding: 'utf-8' });
  assert.equal(JSON.parse(fixed).tools[0].name, 'list_greetings');
  await checkStarterGreetings(workspace, join(workspace, 'apps/workspace'));
  const laboratory = join(workspace, 'apps/laboratory');
  create(laboratory, [laboratory], '--no-web');
  assert.deepEqual(JSON.parse(checkAtRoot().stdout).apps, ['apps/laboratory', 'apps/workspace']);
  const choose = spawnSync('bun', ['run', 'dev'], {
    cwd: workspace,
    encoding: 'utf-8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  assert.equal(choose.status, 1);
  assert.match(choose.stderr, /apps\/laboratory, apps\/workspace/v);
  verify(workspace);
  // Workers Builds invokes verify from the app's directory. Its format and lint checks run there too.
  const memberProbe = join(laboratory, 'lib/quality-probe.ts');
  for (const [invalid, diagnostic] of [
    ['export const total=1;\n', /quality-probe\.ts/v],
    ['debugger;\n', /no-debugger/v],
  ] as const) {
    writeFileSync(memberProbe, invalid);
    const refused = spawnSync('bun', ['run', 'verify'], { cwd: laboratory, encoding: 'utf-8', env });
    assert.equal(refused.status, 1);
    assert.match(refused.stdout + refused.stderr, diagnostic);
  }
  rmSync(memberProbe);
  // An integration with a payer, on its own and as one more app of the workspace.
  const insurer = join(directory, 'insurer');
  create(insurer, [insurer], '--payer', '--no-monorepo');
  execFileSync('bun', ['install', '--ignore-scripts'], { cwd: insurer, stdio: 'inherit' });
  checkInsurer(insurer);
  const coverage = join(workspace, 'apps/coverage');
  create(coverage, [coverage], '--payer', '--authorizations');
  execFileSync('bun', ['install', '--ignore-scripts'], { cwd: workspace, stdio: 'inherit' });
  checkAuthorizations(coverage);
  rmSync(coverage, { recursive: true });
  create(cwd, [cwd], '--no-monorepo');
  const sources = ['vite.config.ts', 'cloudflare.config.ts', 'package.json'];
  const configurations = () => sources.map((file) => readFileSync(join(cwd, file), 'utf-8'));
  const original = configurations();
  verify(cwd);
  // Bun takes other rules in a project with Vite+ unless `bunfig.toml` asks for its own. Exercise them in a generated app.
  const probe = join(cwd, 'lib/lint-probe.ts');
  writeFileSync(
    probe,
    `export function doubled(value: Number) { debugger; return parseInt(value.toString()); }
export let mutable = 3.14159;
export const flat = [[2]].map((x) => x).flat();
export const request = { redirect: 'error' };
export const later = { run: function () { return 1; } };
export const send = () => { fetch('https://example.test'); };
`,
  );
  const lint = spawnSync('bun', ['lint', '--format', 'json', probe], { cwd, encoding: 'utf-8' });
  assert.equal(lint.status, 1, lint.stderr);
  const [report] = JSON.parse(lint.stdout) as { messages: { ruleId: string; severity: number }[] }[];
  const errors = new Set(
    report?.messages.filter(({ severity }) => severity === 2).map(({ ruleId }) => ruleId),
  );
  for (const expected of [
    'no-debugger',
    'func-style',
    '@typescript-eslint/no-wrapper-object-types',
    'unicorn/prefer-array-flat-map',
    'oxc/approx-constant',
    'import/no-mutable-exports',
    'nube/no-fetch-redirect-error',
    'nube/no-legacy-syntax',
    '@typescript-eslint/no-floating-promises',
  ]) {
    assert.ok(errors.has(expected), `bun lint did not report ${expected} in the starter`);
  }
  rmSync(probe);
  // AGENTS.md sends an agent to the pages TanStack Router ships, from an app's folder: they are there in both shapes.
  for (const project of [join(workspace, 'apps/workspace'), cwd]) {
    assert.ok(existsSync(join(project, 'node_modules/@tanstack/react-router/skills/react-router/SKILL.md')));
  }
  const built = join(cwd, '.cloudflare/output/v1');
  /**
   * Reads the last build: `app/auth.tsx` is in it, and whatever its environment holds, it signs nobody in as
   * the developer.
   */
  const checkSignIn = (written: string) => {
    const code = readdirSync(built, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith('.js'))
      .map((entry) => readFileSync(join(entry.parentPath, entry.name), 'utf-8'));
    assert.ok(code.some((text) => text.includes(written)));
    assert.ok(!code.some((text) => text.includes(developmentToken)));
  };
  checkSignIn('Nobody can sign in yet');
  // The build answers in Cloudflare's runtime as `scripts/cloud.ts` checks that it does once deployed.
  for (const server of [
    { cli: 'vp', args: ['preview'], port: 5313, check: checkApp },
    {
      cli: 'cf',
      args: ['dev', '--mode', 'local-editor'],
      port: 5314,
      check: (url: string) => checkService(url, '/v1/greetings'),
    },
  ]) {
    const address = '127.0.0.1';
    const child = spawn(
      join(cwd, 'node_modules/.bin', server.cli),
      [...server.args, '--host', address, '--port', String(server.port), '--strictPort'],
      { cwd, detached: true, stdio: 'ignore' },
    );
    assert.ok(child.pid);
    try {
      await server.check(`http://${address}:${server.port}`);
    } finally {
      process.kill(-child.pid);
    }
  }
  // Nube reads a sound project as one module, and says so when it cannot. The larger example is held to the same.
  const example = resolve('examples/clinic');
  for (const project of [join(workspace, 'apps/workspace'), laboratory, cwd, example]) {
    const { status, stderr } = spawnSync('bun', ['x', 'nube', 'prepare'], {
      cwd: project,
      encoding: 'utf-8',
      // This repository installs the peers of the deprecated presets, for their tests. A new project has none.
      env: { ...process.env, ...(project === example && { NODE_OPTIONS: '--no-deprecation' }) },
    });
    assert.deepEqual({ status, stderr }, { status: 0, stderr: '' });
  }
  // `verify` checks the types and builds at once: what one says is read whole, and its failure is that of `verify`.
  mkdirSync(join(cwd, 'lib'), { recursive: true });
  writeFileSync(join(cwd, 'lib/wrong.ts'), 'export const wrong: string = 1;\n');
  const refused = spawnSync('bun', ['run', 'verify'], {
    cwd,
    env: { ...env, NO_COLOR: '1' },
    encoding: 'utf-8',
  });
  rmSync(join(cwd, 'lib/wrong.ts'));
  assert.notEqual(refused.status, 0);
  assert.match(
    refused.stdout,
    /^lib\/wrong\.ts.* error TS2322: Type 'number' is not assignable to type 'string'\.$/mv,
  );
  assert.match(refused.stdout, /built in/v);

  // The first test the skill gives a project runs as it is, and its command generates what it imports.
  mkdirSync(join(cwd, 'tests'), { recursive: true });
  cpSync(
    resolve('.agents/skills/nube/assets/greetings.test.ts.template'),
    join(cwd, 'tests/skill-greetings.test.ts'),
  );
  rmSync(join(cwd, '.nube'), { recursive: true });
  execFileSync('bun', ['run', 'test'], { cwd, stdio: 'inherit' });

  // Resolve the published subpaths in a consuming project, outside the source workspace.
  execFileSync(
    'node',
    [
      '--input-type=module',
      '-e',
      `
    import assert from 'node:assert/strict';
    import { apiKey } from '@arbol-ai/nube/api-key';
    import { authJwt } from '@arbol-ai/nube/auth-jwt';
    import { auth0Policy, auth0Auth } from '@arbol-ai/nube/auth0';
    import { clerkAuth } from '@arbol-ai/nube/clerk';
    import { cors } from '@arbol-ai/nube/cors';
    import { Diagnosis } from '@arbol-ai/nube/fhir';
    import { mcp } from '@arbol-ai/nube/mcp';
    import { verifyStandardWebhook, webhook } from '@arbol-ai/nube/webhook';
    import { workosPolicy, workosAuth } from '@arbol-ai/nube/workos';
    for (const entry of [workosPolicy, workosAuth, auth0Policy, auth0Auth, clerkAuth, apiKey, authJwt, cors, mcp, webhook, verifyStandardWebhook]) {
      assert.equal(typeof entry, 'function');
    }
    assert.equal(Diagnosis.$id, 'Diagnosis');
  `,
    ],
    { cwd, stdio: 'inherit' },
  );

  // Exercise the packed CLI with a named build. The starter itself needs no Preview or credentials.
  writeFileSync(
    join(cwd, 'nube.config.ts'),
    `import { defineConfig } from '@arbol-ai/nube/config';
import { bindings } from 'cf/config';

export default defineConfig({
  origin: 'https://starter.example.test',
  compatibilityDate: '2026-12-21',
  http: { cors: { origin: ['https://browser.example.test'] } },
  meter: { queue: true },
  env: { BUILD_TARGET: bindings.text('production') },
  environments: { preview: { env: { BUILD_TARGET: bindings.text('preview') } } },
});
`,
  );
  writeFileSync(
    join(cwd, 'meter.ts'),
    `import { defineMeter } from '@arbol-ai/nube/meter';

export default defineMeter({ features: ['greetings'], send: async () => {} });
`,
  );
  writeFileSync(
    join(cwd, 'capture.ts'),
    `import { defineCapture } from '@arbol-ai/nube/capture';

export default defineCapture({ send: async () => {} });
`,
  );
  // Both commands compile the installed project. The metering Queue belongs to production alone.
  const cf = join(cwd, 'node_modules/.bin/cf');
  for (const mode of ['production', 'preview']) {
    execFileSync(cf, ['build', '--mode', mode], { cwd, stdio: 'inherit', env });
    const output = JSON.parse(readFileSync(join(built, 'config.json'), 'utf-8'));
    const worker = JSON.parse(readFileSync(join(built, 'workers/default/worker.config.json'), 'utf-8'));
    assert.deepEqual(output.buildContext, { mode, isPreview: mode === 'preview' });
    assert.deepEqual(worker.env.BUILD_TARGET, { type: 'text', value: mode });
    assert.equal(worker.env.NUBE_USAGE?.type, mode === 'production' ? 'queue' : undefined);
    assert.equal(worker.env.DEVELOPMENT_TOKEN, undefined);
    // Outside Vite the Cloudflare config derives the same bindings directly from the project on disk.
    const fromFile = execFileSync(
      'node',
      [
        '--input-type=module',
        '-e',
        `
      import describe from './cloudflare.config.ts';
      const { worker } = await describe({ mode: process.argv[1], isPreview: process.argv[1] === 'preview' });
      console.log(JSON.stringify(worker.env));
    `,
        mode,
      ],
      { cwd, encoding: 'utf-8' },
    );
    assert.deepEqual(JSON.parse(fromFile), worker.env);
    assert.deepEqual(configurations(), original);
  }
  const previewBuild = { ...env, CLOUDFLARE_PREVIEW_BUILD: 'true' };
  execFileSync(cf, ['build'], { cwd, stdio: 'inherit', env: previewBuild });
  const automatic = JSON.parse(readFileSync(join(built, 'workers/default/worker.config.json'), 'utf-8'));
  assert.deepEqual(automatic.env.BUILD_TARGET, { type: 'text', value: 'preview' });
  assert.equal(automatic.env.NUBE_USAGE, undefined);
  const productionPreview = spawnSync(cf, ['build', '--mode', 'production'], {
    cwd,
    env: previewBuild,
    encoding: 'utf-8',
  });
  assert.notEqual(productionPreview.status, 0);
  assert.match(
    productionPreview.stdout + productionPreview.stderr,
    /bindings, the secrets and the issuer of production/v,
  );
  // A different Cloudflare configuration would build another Worker from the one Nube described.
  const bridge = join(cwd, 'cloudflare.config.ts');
  const generated = readFileSync(bridge, 'utf-8');
  writeFileSync(
    bridge,
    `import { cloudflareConfig } from '@arbol-ai/nube/config';
export default async (context) => {
  const config = await cloudflareConfig(import.meta.dirname)(context);
  return { ...config, worker: { ...config.worker, name: 'other' } };
};`,
  );
  const competing = spawnSync(cf, ['build'], { cwd, encoding: 'utf-8' });
  assert.notEqual(competing.status, 0);
  assert.match(competing.stdout + competing.stderr, /use cloudflareConfig/v);
  writeFileSync(bridge, generated);
  // A rule names an operation the project has. `auth.ts` is part of the application, so its names cannot come from it.
  const auth = join(cwd, 'auth.ts');
  const scopes = readFileSync(auth, 'utf-8');
  writeFileSync(
    auth,
    `${scopes.replace('import { defineRoles', 'import { defineAuth, defineRoles').replace('defineScopes }', 'defineScopes, readPrincipal }')}
export default defineAuth({
  principal: (claims, { operation }) => {
    const isListed = operation === 'listGreetings';
    // @ts-expect-error -- no operation has this name.
    const isMistaken = operation === 'listGreeting';
    return isListed || isMistaken ? readPrincipal(claims) : null;
  },
});
`,
  );
  // A page may ask for the scopes: it gets them alone, not the code that decides who enters.
  writeFileSync(
    join(cwd, 'app/routes/scopes.tsx'),
    `import { createFileRoute } from '@tanstack/react-router';

import { Scope } from '#auth';

export const Route = createFileRoute('/scopes')({ component: () => <p>{Scope.GREETINGS_READ}</p> });
`,
  );
  // The published types hand the project's own Env to what an entry makes, though nothing here names it.
  writeFileSync(
    join(cwd, 'logins.ts'),
    `import { t } from '@arbol-ai/nube';
import { workosLogins } from '@arbol-ai/nube/workos';

export const logins = workosLogins({
  provider: 'acme',
  apiKey: (env) => Object.keys(env satisfies Env).join(' '),
  login: t.Object({ username: t.String() }),
  identity: (organizationId, { username }) => ['acme', organizationId, username],
});
`,
  );
  const cli = (...args: string[]) =>
    execFileSync('node', ['node_modules/@arbol-ai/nube/bin/nube.js', ...args], {
      cwd,
      encoding: 'utf-8',
      env: { ...process.env, NUBE_DEBUG: '1' },
    });
  assert.match(cli('prepare', '--mode', 'preview'), /for preview:/v);
  assert.equal(JSON.parse(cli('prepare', '--mode', 'preview', '--json')).mode, 'preview');
  cli('openapi', '--mode', 'preview');
  const contract = readFileSync(join(cwd, 'openapi.json'), 'utf-8');
  assert.equal(contract, readFileSync(join(cwd, '.nube/openapi.json'), 'utf-8'));
  assert.deepEqual(JSON.parse(contract).servers, [{ url: 'https://starter.example.test/api' }]);
  /**
   * Signs people in as the guide of an identity provider says: with the SDK it installs and the
   * `app/auth.tsx` it shows.
   */
  const signInWith = (provider: string) => {
    const guide = readFileSync(resolve(`docs/guides/${provider}.md`), 'utf-8');
    const [, sdk] = /^bun add (\S+)$/mv.exec(guide) ?? [];
    const [, file] = /^```tsx\n(\/\/ app\/auth\.tsx\n.+?)^```$/msv.exec(guide) ?? [];
    assert.ok(sdk && file, `docs/guides/${provider}.md: no "bun add" line, or no app/auth.tsx`);
    execFileSync('bun', ['add', '--ignore-scripts', sdk], { cwd, stdio: 'inherit' });
    writeFileSync(join(cwd, 'app/auth.tsx'), file);
  };
  // Preview omits the Queue. Type-check the files as generated, without regenerating the default mode.
  const typecheck = (...flags: string[]) =>
    execFileSync(join(cwd, 'node_modules/.bin/tsc'), ['-p', '.', ...flags], { cwd, stdio: 'inherit' });
  for (const provider of ['workos', 'auth0']) {
    signInWith(provider);
    typecheck();
    execFileSync(join(cwd, 'node_modules/.bin/vp'), ['build', '--mode', 'preview'], {
      cwd,
      stdio: 'inherit',
      env,
    });
    checkSignIn('YOUR_CLIENT_ID');
    const files = readdirSync(built, { recursive: true, encoding: 'utf-8' });
    const page = files.find((file) => file.endsWith('index.html')) ?? '';
    const pages = files
      .filter((file) => file.startsWith(dirname(page)) && file.endsWith('.js'))
      .map((file) => readFileSync(join(built, file), 'utf-8'))
      .join('\n');
    assert.match(pages, /starter:greetings:read|greetings:read/v);
    assert.doesNotMatch(pages, /[`'"]listGreeting[`'"]/v);
  }
  const output = JSON.parse(readFileSync(join(built, 'config.json'), 'utf-8'));
  assert.equal(output.buildContext.isPreview, true);
  assert.equal(output.buildContext.mode, 'preview');
  // The types and the lint below read this one.
  signInWith('clerk');
  // What a person starts a resource from compiles, passes the lint and the formatter, and describes itself, as it is.
  const taskList = '/v1/task-lists/$listId';
  for (const [method, path] of [
    ['get', '/v1/task-lists'],
    ['post', '/v1/task-lists'],
    ['get', taskList],
    ['patch', taskList],
    ['delete', taskList],
    ['post', `${taskList}/archive`],
    ['get', '/v1/projects/$projectId/task-lists'],
    ['get', '/v1/me'],
  ] as const) {
    cli('gen', 'route', method, path);
  }
  cli('gen', 'cron', 'weekly-report', '0 8 * * MON');
  // A group no query has would refresh nothing without a word.
  const created = join(cwd, 'routes/v1/task-lists/index.post.ts');
  const contractText = readFileSync(created, 'utf-8');
  writeFileSync(created, contractText.replace('  output:', "  invalidates: ['projets'],\n  output:"));
  assert.throws(
    () => cli('check'),
    /task-lists\/index\.post\.ts: Operation "createTaskList": invalidates names/v,
  );
  // What a module throws is said with its line.
  writeFileSync(
    created,
    contractText.replace('export default', "throw new Error('No lists.');\nexport default"),
  );
  const thrown = contractText.split('\n').findIndex((line) => line.startsWith('export default')) + 1;
  assert.throws(() => cli('check'), new RegExp(`task-lists/index\\.post\\.ts:${thrown}:7`, 'v'));
  writeFileSync(created, contractText);
  assert.equal(JSON.parse(cli('check', '--json')).routes.length, 9);
  typecheck();
  // `tsc --init` turns this on in a project that adopts Nube, whose generated modules nobody there can correct.
  typecheck('--exactOptionalPropertyTypes');
  // The description that `nube gen` writes is the only thing it leaves for a person, and the lint says so.
  const scaffolds = globSync('routes/v1/{me,projects,task-lists}/**/*.ts', { cwd });
  const linted = spawnSync('bun', ['lint', '-f', 'json', ...scaffolds], { cwd, encoding: 'utf-8' });
  const reports = JSON.parse(linted.stdout) as { messages: { ruleId: string }[] }[];
  assert.deepEqual(
    reports.flatMap(({ messages }) => messages.map(({ ruleId }) => ruleId)),
    scaffolds.map(() => 'nube/no-generated-description'),
  );
  for (const file of scaffolds) {
    const text = readFileSync(join(cwd, file), 'utf-8');
    writeFileSync(
      join(cwd, file),
      text.replace('Write one sentence that tells callers what', 'Answers what'),
    );
  }
  execFileSync('bun', ['run', 'check'], { cwd, stdio: 'inherit' });
  checkGrowth(cwd);
} finally {
  if (process.argv.includes('--keep')) {
    console.info(`The projects are in ${directory}.`);
  } else {
    rmSync(directory, { recursive: true, force: true });
  }
}
