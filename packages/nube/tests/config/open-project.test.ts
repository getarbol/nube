import { afterEach, describe, expect, it, setDefaultTimeout, vi } from 'bun:test';
/**
 * A project as the plugin serves and builds it: every file its contract is made of reaches the client, and
 * what a command loads of `.nube/` is its own, whatever another one writes there. Vite's server, build and
 * watchers are the real ones. A project's modules import the built package, so without a build there is
 * nothing to serve.
 */
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { build, createServer, isRunnableDevEnvironment, resolveConfig } from 'vite';
import type { InlineConfig, Plugin, Rolldown, ViteDevServer } from 'vite';

import { nubePlugins } from '../../src/config/plugins';
import { openProject } from '../../src/config/project';
import { packageDirectory } from '../../src/tooling/create';

const OPTIONS = { origin: 'https://notes.example.com', compatibilityDate: '2026-12-01' };
const ROUTE = 'routes/v1/notes/$noteId.get.ts';
const FILES = {
  'package.json': '{"name":"notes","type":"module","imports":{"#lib/*":"./lib/*.ts"}}',
  'index.html': '<div id="root"></div>',
  'app/routes/__root.tsx': '',
  'lib/notes.ts': 'export const longest = 80;\n',
  'lib/unused.ts': '',
  [ROUTE]: `import { defineHandler, t } from '@arbol-ai/nube';
import { longest } from '#lib/notes';

export default defineHandler({
  description: 'Read a note.',
  permissions: ['notes:notes:read'],
  input: { noteId: t.String({ maxLength: longest }) },
  output: { title: t.String() },
  handler: () => ({ title: 'Groceries' }),
});
`,
};

const servers: ViteDevServer[] = [];
const directories: string[] = [];
afterEach(async () => {
  vi.unstubAllEnvs();
  await Promise.all(servers.splice(0).map((server) => server.close()));
  for (const directory of directories.splice(0)) {
    // A server that has closed can still be writing its last file.
    rmSync(directory, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  }
});

/** A project on disk, and how to write and read its files. */
const notesProject = () => {
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'nube-open-'));
  directories.push(root);
  const write = (name: string, text: string) => {
    mkdirSync(dirname(join(root, name)), { recursive: true });
    writeFileSync(join(root, name), text);
  };
  for (const [name, text] of Object.entries(FILES)) {
    write(name, text);
  }
  mkdirSync(join(root, 'node_modules/@arbol-ai'), { recursive: true });
  symlinkSync(packageDirectory(), join(root, 'node_modules/@arbol-ai/nube'), 'dir');
  return { root, write, client: () => readFileSync(join(root, '.nube/client.ts'), 'utf-8') };
};

/** Waits for what follows from a change, which the watcher sees some time after it. */
const eventually = async (expected: () => void) => await vi.waitFor(expected, { timeout: 10_000 });

/** Vite's configuration of a project with Nube's own plugin alone, as every command but a test has it. */
const configured = async (root: string): Promise<InlineConfig & { plugins: Plugin[] }> => {
  vi.stubEnv('VITEST', '');
  const plugins = (await nubePlugins(OPTIONS)).flat() as Plugin[];
  return {
    root,
    configFile: false,
    logLevel: 'silent',
    plugins: plugins.filter(({ name }) => name === 'nube'),
  };
};

/** Vite's server: the files it saw change, what it told the Worker and what the Worker loads. */
const serve = async (root: string) => {
  const config = await configured(root);
  const server = await createServer({ ...config, server: { middlewareMode: true, ws: false } });
  servers.push(server);
  const { ssr: worker } = server.environments;
  if (!isRunnableDevEnvironment(worker)) {
    throw new TypeError('Vite runs the modules of this environment.');
  }
  const seen: string[] = [];
  server.watcher.on('change', (file) => seen.push(file));
  const folders = ['lib', dirname(ROUTE)].map((folder) => join(root, folder));
  await eventually(() =>
    expect(Object.keys(server.watcher.getWatched())).toEqual(expect.arrayContaining(folders)),
  );
  const { client: browser } = server.environments;
  return {
    seen,
    told: vi.spyOn(worker.hot, 'send'),
    toldBrowser: vi.spyOn(browser.hot, 'send'),
    /** A module of `.nube/` as the browser downloads it. */
    downloads: async (module: string) => (await browser.transformRequest(`/.nube/${module}`))?.code,
    loads: async <T>(module: string): Promise<T> => await worker.runner.import(join(root, '.nube', module)),
  };
};

const built = existsSync(join(packageDirectory(), 'dist/index.js'));

setDefaultTimeout(30_000);

describe.skipIf(!built)('an open project', () => {
  it('admits the development token while another command prepares it for production', async () => {
    const { root } = notesProject();
    const { seen, loads } = await serve(root);
    const tokens = async () =>
      (await loads<{ application: { tokens: object } }>('config.ts')).application.tokens;
    expect(await tokens()).toHaveProperty('development');
    await openProject(root, OPTIONS, 'production');
    const written = join(root, '.nube/config.ts');
    expect(readFileSync(written, 'utf-8')).not.toContain('development');
    await eventually(() => expect(seen).toContain(written));
    expect(await tokens()).toHaveProperty('development');
  });

  it('traces the queries of a project that depends on pg, and not of one whose scripts alone do', async () => {
    const { root, write } = notesProject();
    const worker = async (manifest: object) => {
      write('package.json', JSON.stringify({ ...JSON.parse(FILES['package.json']), ...manifest }));
      const project = await openProject(root, OPTIONS, 'production', 'production');
      const { generated } = project.current().prepared;
      return [...generated].find(([name]) => name.endsWith('/worker.ts'))?.[1];
    };
    const called = "import { Client } from 'pg';";
    expect(await worker({ dependencies: { pg: '8.23.1' } })).toMatch(
      new RegExp(`${RegExp.escape(called)}[^]*tracePostgres\\(Client\\);`, 'v'),
    );
    expect(await worker({ devDependencies: { pg: '8.23.1' } })).not.toContain('tracePostgres');
  });

  it('serves the browser its own client, whatever another command writes', async () => {
    const { root, write } = notesProject();
    const { seen, downloads, toldBrowser } = await serve(root);
    const before = await downloads('client.ts');
    expect(before).toContain('getNote');
    toldBrowser.mockClear();
    write('.nube/client.ts', 'export const other = true;\n');
    await eventually(() => expect(seen).toContain(join(root, '.nube/client.ts')));
    expect(await downloads('client.ts')).toBe(before);
    expect(toldBrowser).not.toHaveBeenCalled();
    write('lib/notes.ts', 'export const longest = 120;\n');
    await eventually(() => expect(toldBrowser).toHaveBeenCalled());
    expect(await downloads('client.ts')).toMatch(/"?maxLength"?: ?120/v);
  });

  it('keeps no page of an operation that is gone', async () => {
    const { root, write } = notesProject();
    const removed = 'routes/v1/notes/$noteId.delete.ts';
    write(removed, FILES[ROUTE]);
    await openProject(root, OPTIONS, 'production');
    const pages = () => readdirSync(join(root, '.nube/operations'));
    expect(pages().toSorted()).toEqual(['deleteNote.md', 'getNote.md']);
    rmSync(join(root, removed));
    await openProject(root, OPTIONS, 'production');
    expect(pages()).toEqual(['getNote.md']);
  });

  it('builds the browser and the Worker with one configuration, unless the project says otherwise', async () => {
    const config = await configured(notesProject().root);
    const sharesConfiguration = async (own: InlineConfig) =>
      (await resolveConfig({ ...config, ...own }, 'build')).builder?.sharedConfigBuild;
    expect(await sharesConfiguration({})).toBe(true);
    expect(await sharesConfiguration({ builder: { sharedConfigBuild: false } })).toBe(false);
  });

  it('answers in development at the address of the project, where a Service Binding calls it', async () => {
    const { server } = await resolveConfig(await configured(notesProject().root), 'serve');
    expect(server.allowedHosts).toContain('notes.example.com');
  });

  it('gives the client what a schema of lib/ says, and what a new file says that corrects a contract', async () => {
    const { root, write, client } = notesProject();
    const { told } = await serve(root);
    expect(client()).toContain('"maxLength":80');
    write('lib/notes.ts', 'export const longest = 120;\n');
    await eventually(() => expect(client()).toContain('"maxLength":120'));
    told.mockClear();
    write(ROUTE, FILES[ROUTE].replace('#lib/notes', '#lib/limits'));
    await eventually(() => expect(told).toHaveBeenCalledWith(expect.objectContaining({ type: 'error' })));
    write('lib/limits.ts', 'export const longest = 40;\n');
    await eventually(() => expect(client()).toContain('"maxLength":40'));
  });

  it('builds its own modules while vp dev prepares it for development', async () => {
    const { root } = notesProject();
    const { plugins, ...config } = await configured(root);
    const development: Plugin = {
      name: 'development',
      async buildStart() {
        await openProject(root, OPTIONS, 'development');
      },
    };
    const { output } = (await build({
      ...config,
      plugins: [...plugins, development],
      build: { ssr: '.nube/config.ts', write: false },
    })) as Rolldown.RolldownOutput;
    expect(readFileSync(join(root, '.nube/config.ts'), 'utf-8')).toContain('DEVELOPMENT_TOKEN');
    expect(output[0].code).toContain(OPTIONS.origin);
    expect(output[0].code).not.toContain('DEVELOPMENT_TOKEN');
  });

  it('refuses to build a Preview with what production has', async () => {
    const { root } = notesProject();
    const config = await configured(root);
    vi.stubEnv('CLOUDFLARE_PREVIEW_BUILD', 'true');
    await expect(resolveConfig({ ...config }, 'build', 'production')).rejects.toThrow(
      /this Preview would be built with the bindings, the secrets and the issuer of production/v,
    );
    vi.stubEnv('CLOUDFLARE_PREVIEW_BUILD', '');
    await expect(resolveConfig({ ...config }, 'build', 'production')).resolves.toBeDefined();
  });

  it('builds again what its files say, also after a change that is refused', async () => {
    const { root, write } = notesProject();
    const config = await configured(root);
    const watcher = await build({ ...config, build: { ssr: '.nube/app.ts', watch: {} } });
    if (!('close' in watcher)) {
      throw new TypeError('Vite watches this build.');
    }
    const ended: string[] = [];
    watcher.on('event', ({ code }) => {
      ended.push(code);
    });
    const worker = () => readFileSync(join(root, 'dist/app.js'), 'utf-8');
    await eventually(() => expect(worker()).toContain('getNote'));
    write(ROUTE, FILES[ROUTE].replace('notes:notes:read', 'read'));
    await eventually(() => expect(ended).toContain('ERROR'));
    write(ROUTE, FILES[ROUTE]);
    write('routes/v1/notes/$noteId.delete.ts', FILES[ROUTE]);
    await eventually(() => expect(worker()).toContain('deleteNote'));
    await watcher.close();
  });

  it('serves a new route once it passes, and the others meanwhile', async () => {
    const { root, write } = notesProject();
    const { told, loads } = await serve(root);
    const operations = async () =>
      Object.keys((await loads<{ app: { operations: object } }>('app.ts')).app.operations);
    expect(await operations()).toEqual(['getNote']);
    write('routes/v1/notes/$noteId.delete.ts', FILES[ROUTE].replace('notes:notes:read', 'read'));
    await eventually(() => expect(told).toHaveBeenCalledWith(expect.objectContaining({ type: 'error' })));
    expect(await operations()).toEqual(['getNote']);
    write('routes/v1/notes/$noteId.delete.ts', FILES[ROUTE]);
    await eventually(() =>
      expect(told).toHaveBeenCalledWith(expect.objectContaining({ type: 'full-reload' })),
    );
    expect(await operations()).toEqual(['deleteNote', 'getNote']);
  });

  it('is read once for all the changes made while it is read', async () => {
    const project = await openProject(notesProject().root, OPTIONS, 'development');
    const running = project.update();
    await Promise.resolve();
    const waiting = project.update();
    expect(waiting).not.toBe(running);
    expect(project.update()).toBe(waiting);
    expect(await Promise.all([running, waiting])).toEqual([[], []]);
  });

  it('is made of the files Nube looks for and of those they import', async () => {
    const { root } = notesProject();
    const project = await openProject(root, OPTIONS, 'development');
    const isSource = (file: string) => project.isSource(join(root, file));
    expect([ROUTE, 'crons/daily.ts', 'errors.ts', 'index.html', 'lib/notes.ts'].every(isSource)).toBe(true);
    expect(['lib/unused.ts', 'app/routes/__root.tsx', 'package.json'].some(isSource)).toBe(false);
  });

  it('stays as it was while it is refused, and any file but a page may correct it', async () => {
    const { root, write } = notesProject();
    const project = await openProject(root, OPTIONS, 'development');
    const accepted = project.current();
    write(ROUTE, FILES[ROUTE].replace('#lib/notes', '#lib/limits'));
    await expect(project.update()).rejects.toThrow('#lib/limits');
    expect(project.current()).toBe(accepted);
    const isSource = (file: string) => project.isSource(join(root, file));
    expect(isSource('lib/limits.ts')).toBe(true);
    expect(['app/routes/__root.tsx', '.nube/client.ts'].some(isSource)).toBe(false);
  });
});
