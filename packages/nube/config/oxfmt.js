/** `@arbol-ai/nube/oxfmt`: the oxfmt preset for code built on Nube. */
import { defineConfig } from 'oxfmt';
import ultracite from 'ultracite/oxfmt';

process.emitWarning(
  '@arbol-ai/nube/oxfmt is deprecated, and the next major version removes it. Move to bunfig.toml: https://github.com/getarbol/nube/blob/main/docs/guides/lint-and-format.md#move-from-the-presets',
  { type: 'DeprecationWarning', code: 'NUBE_OXFMT_PRESET' },
);

/**
 * Formatting for code built on Nube: Ultracite's, with single quotes and 110 columns, prose kept as written,
 * and generated or vendored files left alone. Use it as is, `export { default } from '@arbol-ai/nube/oxfmt'`,
 * or spread it and add ignore patterns.
 *
 * @deprecated The next major version removes it. Write lint and format in `bunfig.toml`: see
 *   [Move from the presets](https://github.com/getarbol/nube/blob/main/docs/guides/lint-and-format.md#move-from-the-presets).
 */
export default defineConfig({
  ...ultracite,
  printWidth: 110,
  singleQuote: true,
  proseWrap: 'preserve',
  ignorePatterns: [
    ...ultracite.ignorePatterns,
    '**/.private/**',
    '**/.cloudflare/**',
    '**/.nube/**',
    '**/.wrangler/**',
    '**/dist/**',
    '**/openapi*.json',
    '**/.agents/**',
    '**/.claude/**',
    '**/.codex/**',
    '**/.tanstack/**',
    '**/routeTree.gen.ts',
    '**/paraglide/**',
    'bun.lock',
    'CLAUDE.md',
    'AGENTS.md',
  ],
});
