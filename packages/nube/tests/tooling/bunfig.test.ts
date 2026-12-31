import { afterAll, describe, expect, it } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * The `bunfig.toml` a new project receives: `bun lint` takes it as it is, refuses what the lint guide says,
 * and this repository keeps the same rules.
 */

const PLUGIN = '@arbol-ai/nube/lint-plugin';
const starter = readFileSync(
  new URL('../../templates/project/bunfig.toml.template', import.meta.url),
  'utf-8',
);
const plugin = fileURLToPath(new URL('../../config/lint-plugin.js', import.meta.url));

const root = mkdtempSync(join(tmpdir(), 'nube-bunfig-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));
writeFileSync(join(root, 'bunfig.toml'), starter.replace(PLUGIN, plugin));
// With Vite+ among its dependencies, as every project has it, Bun would take the defaults of oxlint.
writeFileSync(
  join(root, 'package.json'),
  '{ "type": "module", "devDependencies": { "vite-plus": "1.12.0" } }',
);

/** The format and the lint that a `bunfig.toml` states, which Bun imports as a module. */
const sections = async (path: string): Promise<Record<'fmt' | 'lint', Record<string, unknown>>> => {
  const { default: configuration } = (await import(path)) as {
    default: Record<'fmt' | 'lint', Record<string, unknown>>;
  };
  return configuration;
};

/** The rules that a file of the project breaks, each once and in order. */
const brokenRules = (path: string, code: string): string[] => {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), code);
  const lint = spawnSync(process.execPath, ['lint', '--no-script', '-f', 'json', path], {
    cwd: root,
    encoding: 'utf-8',
  });
  expect(lint.status, lint.stderr).toBeLessThan(2);
  const [report] = JSON.parse(lint.stdout) as { messages: { ruleId: string | null }[] }[];
  // What says that a file is ignored has no rule.
  const broken = new Set(report?.messages.flatMap(({ ruleId }) => ruleId ?? []));
  return [...broken].toSorted();
};

describe("a new project's bunfig.toml", () => {
  it('has the rules, the categories and the format of this repository', async () => {
    const [ours, theirs] = await Promise.all([
      sections(fileURLToPath(new URL('../../../../bunfig.toml', import.meta.url))),
      sections(join(root, 'bunfig.toml')),
    ]);
    const { flavor, categories, rules } = theirs.lint;
    expect(ours.lint).toMatchObject({ flavor, categories, rules });
    const { ignorePatterns: _, ...style } = theirs.fmt;
    expect(ours.fmt).toMatchObject(style);
  });

  it('accepts code that follows the guide', () => {
    const code = "export const noteTitle = (title: string): string => title.trim() || 'Untitled';\n";
    expect(brokenRules('lib/note.ts', code)).toStrictEqual([]);
  });

  it("refuses what breaks a Worker with Nube's rules and with Bun's own", () => {
    const code = [
      "import { z } from 'zod';",
      '',
      'export const data = z.string();',
      'export const issuer = process.env.ISSUER;',
      "export const send = () => fetch('https://example.test', { redirect: 'error' });",
      '',
    ].join('\n');
    expect(brokenRules('lib/broken.ts', code)).toStrictEqual([
      '@typescript-eslint/no-restricted-imports',
      '@typescript-eslint/no-unsafe-assignment',
      '@typescript-eslint/no-unsafe-call',
      '@typescript-eslint/no-unsafe-member-access',
      '@typescript-eslint/no-unsafe-return',
      'no-restricted-properties',
      'nube/no-fetch-redirect-error',
      'nube/no-generic-name',
    ]);
  });

  it('refuses `function`, except in a generator, and a type forced through unknown', () => {
    const allowed = [
      'export const countNotes = function* () {',
      '  yield 1;',
      '};',
      'export const counter = {',
      '  notes: 1,',
      '  count() {',
      '    return this.notes;',
      '  },',
      '  get total() {',
      '    return this.notes;',
      '  },',
      '};',
      '',
    ].join('\n');
    expect(brokenRules('lib/counter.ts', allowed)).toStrictEqual([]);
    const refused = [
      'export function countNotes(): number {',
      '  return 1;',
      '}',
      'export const counter = {',
      '  count: function (): number {',
      '    return 1;',
      '  },',
      '};',
      'export const title = countNotes as unknown as string;',
      '',
    ].join('\n');
    expect(brokenRules('lib/refused.ts', refused)).toStrictEqual([
      'func-style',
      'nube/no-legacy-syntax',
      'nube/no-unknown-cast',
      'object-shorthand',
    ]);
  });

  it('refuses what newer JavaScript replaced, and lets a page keep `Date`', () => {
    const code = [
      "import type { Locale } from 'date-fns';",
      '',
      'export type Language = Locale;',
      'export const opening = (title: string): object => {',
      '  var opened = new Date();',
      '  return Object.assign({}, { title, opened });',
      '};',
      'export const isNote = (text: string): boolean => /^note_[a-z]+$/u.test(text);',
      '',
    ].join('\n');
    expect(brokenRules('lib/legacy.ts', code)).toStrictEqual([
      '@typescript-eslint/no-restricted-imports',
      'no-var',
      'nube/no-legacy-api',
      'prefer-object-spread',
      'require-unicode-regexp',
    ]);
    expect(brokenRules('app/today.ts', 'export const today = (): Date => new Date();\n')).toStrictEqual([]);
  });

  it('lets a script read process.env and leaves generated files alone', () => {
    expect(brokenRules('scripts/seed.ts', 'export const issuer = process.env.ISSUER;\n')).toStrictEqual([]);
    expect(brokenRules('app/routeTree.gen.ts', 'export const data = 1;\n')).toStrictEqual([]);
  });
});
