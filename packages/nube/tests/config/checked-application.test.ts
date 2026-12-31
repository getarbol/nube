import { afterEach, expect, it, vi } from 'bun:test';

/**
 * The Worker's bundle says that its application is checked, so it starts without checking it again. Only a
 * build says so, and only of the Worker: `vp dev` and the browser's code keep every check they have.
 */
import { build as bundle } from 'vite';
import type { Plugin, Rolldown } from 'vite';

import { nubePlugins } from '../../src/config/plugins';

afterEach(() => {
  vi.unstubAllEnvs();
});

/** What Nube's plugin adds to one of Vite's environments under a command. */
const environment = async (name: string, command: 'build' | 'serve', build: object = {}) => {
  vi.stubEnv('VITEST', 'true');
  const plugins = await nubePlugins({ origin: 'https://notes.example.com', compatibilityDate: '2026-12-01' });
  const plugin = (plugins as Plugin[]).find((candidate) => candidate.name === 'nube');
  const configure = plugin?.configEnvironment as unknown as (
    name: string,
    config: object,
    context: { command: string },
  ) => { define?: object; build?: { minify?: unknown } } | undefined;
  return configure(name, { build }, { command });
};

it('marks the application of a built Worker as checked', async () => {
  expect(await environment('notes', 'build')).toStrictEqual({
    define: { 'globalThis.NUBE_APPLICATION_CHECKED': 'true' },
    build: { minify: true },
  });
});

it('leaves out of the bundle of a built Worker what only refuses a declaration', async () => {
  const bundled = async (command: 'build' | 'serve') => {
    const { define = {} } = (await environment('notes', command)) ?? {};
    const output = await bundle({
      configFile: false,
      logLevel: 'silent',
      define,
      ssr: { noExternal: true },
      build: { write: false, minify: true, ssr: 'src/index.ts' },
    });
    const { output: files } = output as Rolldown.RolldownOutput;
    return files.map((file) => (file.type === 'chunk' ? file.code : '')).join('\n');
  };
  const [built, served] = await Promise.all([bundled('build'), bundled('serve')]);
  for (const refusal of [
    'the HTTPS address the service answers at',
    'the name of an operation is camelCase',
    'capitals joined by underscores',
    'another error has this code',
    'are no schemas',
    'A note of yours starts with x-',
    'discriminator externalDocs xml secret',
  ]) {
    expect(served, refusal).toContain(refusal);
    expect(built.includes(refusal), refusal).toBe(false);
  }
});

it('keeps the checks under vp dev, and says nothing to the browser build', async () => {
  expect(await environment('notes', 'serve')).toStrictEqual({ build: { minify: true } });
  expect(await environment('client', 'build')).toBeUndefined();
});

it('keeps what the project states about minifying', async () => {
  expect((await environment('notes', 'build', { minify: false }))?.build).toStrictEqual({ minify: false });
});
