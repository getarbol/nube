/**
 * `@arbol-ai/nube/oxfmt`: the oxfmt preset for code built on Nube.
 */
import { defineConfig } from 'oxfmt';
import ultracite from 'ultracite/oxfmt';

/**
 * Formatting for code built on Nube: Ultracite's, with single quotes and 110 columns, prose kept
 * as written, and generated or vendored files left alone. Use it as is,
 * `export { default } from '@arbol-ai/nube/oxfmt'`, or spread it and add ignore patterns.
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
