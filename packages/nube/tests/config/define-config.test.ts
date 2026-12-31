import { afterAll, afterEach, describe, expect, it, vi } from 'bun:test';
/**
 * `defineConfig`: `nube.config.ts` is the project's one configuration. Vite+ reads it through the line in
 * `vite.config.ts` and the `nube` command through `loadOptions`, so both follow the same options, and reading
 * them runs no plugin. Each test configures a project in a directory of its own and removes it.
 */
import { cpSync, mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import type { UserConfig } from 'vite-plus';

import { defineConfig } from '../../src/config';
import type { NubeConfig } from '../../src/config';
import { defaultMode, loadOptions } from '../../src/config/options-file';

const OPTIONS = { origin: 'https://notes.example.com', compatibilityDate: '2026-12-01' };
const BRIDGE = "export { default } from './nube.config';\n";
const SOURCE = join(import.meta.dirname, '../../src/config/index.ts');

const made: string[] = [];
afterAll(() => {
  for (const directory of made.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

/** An ES module project with these files. */
const project = (files: Record<string, string>): string => {
  const root = mkdtempSync(join(tmpdir(), 'nube-config-'));
  made.push(root);
  for (const [name, text] of Object.entries({ 'package.json': '{ "type": "module" }', ...files })) {
    writeFileSync(join(root, name), text);
  }
  return root;
};

/** Imports the published configuration in a project whose installed peers belong to that project alone. */
const consumer = async (kind: 'bun' | 'vite-plus'): Promise<typeof defineConfig> => {
  const root = project({ 'consumer.mjs': "export { defineConfig } from '@arbol-ai/nube/config';" });
  const modules = join(root, 'node_modules');
  const installed = join(modules, '@arbol-ai/nube');
  const source = join(import.meta.dirname, '../..');
  mkdirSync(installed, { recursive: true });
  for (const path of ['package.json', 'dist', 'config']) {
    cpSync(join(source, path), join(installed, path), { recursive: true });
  }
  const peers = ['oxfmt', 'oxlint', 'ultracite'];
  for (const name of readdirSync(join(source, 'node_modules'))) {
    if (!name.startsWith('.') && !peers.includes(name)) {
      symlinkSync(join(source, 'node_modules', name), join(modules, name), 'dir');
    }
  }
  if (kind === 'vite-plus') {
    for (const peer of peers) {
      symlinkSync(join(source, 'tests/fixtures/vite-plus/node_modules', peer), join(modules, peer), 'dir');
    }
  }
  const imported = (await import(
    pathToFileURL(join(root, 'consumer.mjs')).href
  )) as typeof import('../../src/config');
  return imported.defineConfig;
};

/** What `vp` reads from a configuration. */
const resolved = async (config: NubeConfig, configure = defineConfig): Promise<UserConfig> =>
  await configure(config)({ command: 'build', mode: 'production' });

describe('defineConfig', () => {
  it("states Nube's lint and format presets, which vp check reads without running a plugin", async () => {
    const config = await resolved(OPTIONS, await consumer('vite-plus'));
    expect(config.lint?.jsPlugins).toBeDefined();
    expect(config.fmt?.ignorePatterns).toContain('**/.nube/**');
    expect(config.staged).toStrictEqual({ '*': 'vp check --fix' });
  });

  it('warns that each preset is deprecated, and says where to move', async () => {
    const warned = vi.spyOn(process, 'emitWarning').mockImplementation(() => {});
    await resolved(OPTIONS, await consumer('vite-plus'));
    for (const preset of ['oxlint', 'oxfmt']) {
      expect(warned).toHaveBeenCalledWith(
        expect.stringMatching(`^@arbol-ai/nube/${preset} is deprecated.+#move-from-the-presets$`),
        { type: 'DeprecationWarning', code: `NUBE_${preset.toUpperCase()}_PRESET` },
      );
    }
    warned.mockRestore();
  });

  it('runs staged checks with Bun in a project without the Vite+ preset peers', async () => {
    const configure = await consumer('bun');
    const config = await resolved(OPTIONS, configure);
    expect(config.lint).toBeUndefined();
    expect(config.fmt).toBeUndefined();
    expect(config.staged).toStrictEqual({ '*': ['bun lint --fix', 'bun fmt'] });
    const staged = { '*.ts': 'bun lint' };
    expect((await resolved({ ...OPTIONS, vite: { staged } }, configure)).staged).toStrictEqual(staged);
  });

  it('gives Vite+ what vite states, over the presets', async () => {
    const config = await resolved({
      ...OPTIONS,
      vite: { fmt: { printWidth: 80 }, server: { port: 4000 } },
    });
    expect(config.fmt).toStrictEqual({ printWidth: 80 });
    expect(config.server).toStrictEqual({ port: 4000 });
  });

  it('says when a lint configuration drops the guardrails of the preset', async () => {
    const configure = await consumer('vite-plus');
    const warned = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { lint } = await resolved(OPTIONS, configure);
    await resolved({ ...OPTIONS, vite: { lint: { extends: [lint ?? {}] } } }, configure);
    await resolved({ ...OPTIONS, vite: { lint: { ...lint } } }, configure);
    expect(warned).not.toHaveBeenCalled();
    await resolved({ ...OPTIONS, vite: { lint: { rules: { eqeqeq: 'off' } } } }, configure);
    expect(warned).toHaveBeenCalledWith(expect.stringContaining('bunfig.toml'));
    warned.mockRestore();
  });
});

describe('defaultMode', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  const previews = { ...OPTIONS, environments: { preview: {} } };

  it('builds production unless Cloudflare builds a Preview', async () => {
    const config = await resolved(previews);
    expect(config.mode).toBe('production');
    expect(defaultMode(previews)).toBe('production');
  });

  it('builds the preview environment for a Preview, with no flag', async () => {
    vi.stubEnv('CLOUDFLARE_PREVIEW_BUILD', 'true');
    const config = await resolved(previews);
    expect(config.mode).toBe('preview');
    expect(defaultMode(previews)).toBe('preview');
  });

  it('builds a Preview of a project that declares none as production', () => {
    vi.stubEnv('CLOUDFLARE_PREVIEW_BUILD', 'true');
    expect(defaultMode(OPTIONS)).toBe('production');
    expect(defaultMode({ ...OPTIONS, environments: { staging: {} } })).toBe('production');
  });

  it("leaves vp dev and vp test the mode of Vite's own", async () => {
    vi.stubEnv('CLOUDFLARE_PREVIEW_BUILD', 'true');
    const config = await defineConfig(previews)({ command: 'serve', mode: 'development' });
    expect(config.mode).toBeUndefined();
  });
});

describe('loadOptions', () => {
  const config = `import { defineConfig } from ${JSON.stringify(SOURCE)};\nexport default defineConfig(${JSON.stringify(OPTIONS)});\n`;

  it('reads the options nube.config.ts states', async () => {
    const root = project({ 'nube.config.ts': config, 'vite.config.ts': BRIDGE });
    const options = await loadOptions(root, 'production');
    expect(options).toStrictEqual(OPTIONS);
  });

  it('names the missing nube.config.ts', async () => {
    const root = project({ 'vite.config.ts': 'export default {};\n' });
    await expect(loadOptions(root, 'production')).rejects.toThrow(/Found no nube\.config\.ts/v);
  });

  it('gives the line vite.config.ts must hold when it configures something else', async () => {
    const root = project({ 'nube.config.ts': config, 'vite.config.ts': 'export default {};\n' });
    await expect(loadOptions(root, 'production')).rejects.toThrow("export { default } from './nube.config';");
  });
});
