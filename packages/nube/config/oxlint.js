/** `@arbol-ai/nube/oxlint`: the oxlint preset for code built on Nube. */
import { fileURLToPath } from 'node:url';

import { defineConfig } from 'oxlint';
import core from 'ultracite/oxlint/core';

process.emitWarning(
  '@arbol-ai/nube/oxlint is deprecated, and the next major version removes it. Move to bunfig.toml: https://github.com/getarbol/nube/blob/main/docs/guides/lint-and-format.md#move-from-the-presets',
  { type: 'DeprecationWarning', code: 'NUBE_OXLINT_PRESET' },
);

/** Why an import of another HTTP router is refused. */
const ONE_ROUTER =
  'Nube serves HTTP and MCP from one definition; a second router splits the contract. Use plain routes or mounts for anything else.';

/** Files that run outside a Worker: tests, scripts, examples and tool configuration. */
const OUTSIDE_WORKERS = [
  '**/tests/**',
  '**/*.test.{ts,tsx,mts}',
  '**/*.spec.{ts,tsx,mts}',
  '**/scripts/**',
  '**/examples/**',
  '**/*.config.{ts,mts,js,mjs}',
];

/**
 * Lint for code built on Nube: Ultracite's core rules, the framework's guardrails (each names the mistake it
 * prevents) and the few relaxations Nube code needs. Use it as is, `export { default } from
 * '@arbol-ai/nube/oxlint'`, or extend it with your framework's preset. See docs/guides/lint-and-format.md.
 *
 * @deprecated The next major version removes it. Write lint and format in `bunfig.toml`: see
 *   [Move from the presets](https://github.com/getarbol/nube/blob/main/docs/guides/lint-and-format.md#move-from-the-presets).
 */
export default defineConfig({
  extends: [core],
  jsPlugins: [fileURLToPath(new URL('oxlint-plugin.js', import.meta.url))],
  ignorePatterns: [
    ...core.ignorePatterns,
    '**/.cloudflare',
    '**/.nube',
    '**/.wrangler',
    '**/.private',
    '**/.agents',
    '**/.claude',
    '**/.codex',
    // What a web app's tools generate: TanStack Router's cache and Paraglide's compiled messages.
    '**/.tanstack',
    '**/routeTree.gen.ts',
    '**/paraglide',
  ],
  rules: {
    // Guardrails: each one has broken, or would silently weaken, a Nube service.
    'nube/no-fetch-redirect-error': 'error',
    // What only the source shows of an operation: a failure it throws or drops, an access it asks for and does
    // not await, a generated example it keeps, and a query of a table with organizationId that the caller's organization does not filter.
    'nube/throw-error': 'error',
    'nube/await-access': 'error',
    'nube/no-generated-description': 'warn',
    'nube/tenant-filter': 'error',
    'nube/tenant-input': 'warn',
    'no-restricted-properties': [
      'error',
      {
        object: 'process',
        property: 'env',
        message:
          'A Worker reads configuration from its env bindings and secrets from the Secrets Store (await env.NAME.get()); process.env is not its configuration.',
      },
    ],
    'no-restricted-imports': [
      'error',
      {
        paths: [
          {
            name: 'zod',
            message:
              "Nube schemas are TypeBox: use t from '@arbol-ai/nube' ('@arbol-ai/nube/schemas' in a browser).",
          },
          { name: 'hono', message: ONE_ROUTER },
          { name: 'elysia', message: ONE_ROUTER },
        ],
      },
    ],

    // Fetch handlers are asynchronous by design; this rule is about Express-style servers.
    'oxc/no-async-endpoint-handlers': 'off',
    // Code is read more than it is written: a function a reader cannot hold in mind, and a name that would fit
    // anything, are errors. `complexity` counts every branch alike, so a flat list of checks scores as badly as
    // nested ones: the cognitive measure takes its place.
    'nube/cognitive-complexity': 'error',
    'nube/no-generic-name': 'error',
    'eslint/complexity': 'off',
    'eslint/max-depth': ['error', 3],
    'eslint/max-nested-callbacks': ['error', 3],
    'eslint/max-params': ['error', 4],
    // Definitions keep their semantic order (scope, title, description, …), not an alphabetical one.
    'eslint/sort-keys': 'off',
    // Top-down modules, and TypeBox's value-and-type pairs of one name.
    'eslint/no-use-before-define': 'off',
    'eslint/no-redeclare': 'off',
    'import/no-named-as-default': 'off',
    'unicorn/prefer-export-from': 'off',
    'unicorn/prefer-ternary': 'off',
    'unicorn/no-useless-undefined': 'off',
    // Worker entrypoints and Durable Objects are classes whose methods need not touch `this`.
    'eslint/class-methods-use-this': 'off',
    // Env and Worker entrypoint interfaces, and exact vendor shapes, keep their declared form.
    'typescript/consistent-type-definitions': 'off',
    'typescript/no-empty-interface': 'off',
    'typescript/no-empty-object-type': 'off',
    // Protocol parsers and codecs work with ASCII groups, code units and bits.
    'eslint/require-unicode-regexp': 'off',
    'eslint/prefer-named-capture-group': 'off',
    'unicorn/prefer-code-point': 'off',
    'eslint/no-bitwise': 'off',
    // Paginating a provider or retrying one step at a time is sequential on purpose.
    'eslint/no-await-in-loop': 'off',
    // Best-effort cleanup, such as cancelling a body, must never mask the original failure.
    'promise/prefer-await-to-then': 'off',
    'eslint/no-empty-function': 'off',
    // Node tooling imports stay explicit, and immutable option defaults stay local.
    'unicorn/import-style': 'off',
    'unicorn/no-object-as-default-parameter': 'off',
    // A route file names its path parameter as its input field: `[taskId].get.ts`.
    'unicorn/filename-case': [
      'error',
      {
        case: 'kebabCase',
        ignore: [
          String.raw`^(?:\[[a-z][A-Za-z0-9]*\]|\$[a-z][A-Za-z0-9]*)(?:\.(?:get|post|put|patch|delete))?(?:\.(?:dev|prod))?\.[cm]?[jt]sx?$`,
        ],
      },
    ],
  },
  overrides: [
    {
      // A Workflow step answers a promise, whether or not its work waits for anything.
      files: ['**/workflows/**'],
      rules: { 'eslint/require-await': 'off' },
    },
    {
      files: OUTSIDE_WORKERS,
      rules: {
        // Node runs these: its fetch honors redirect: 'error', and process.env is its configuration.
        'nube/no-fetch-redirect-error': 'off',
        'no-restricted-properties': 'off',
        // Tests, seeds and scripts read every tenant's rows on purpose; no caller chooses the organization.
        'nube/tenant-filter': 'off',
        'nube/tenant-input': 'off',
        // Tests exercise JSON wire behavior and native promise signatures.
        'unicorn/prefer-structured-clone': 'off',
        'unicorn/consistent-function-scoping': 'off',
        'unicorn/no-await-expression-member': 'off',
        'eslint/require-await': 'off',
        'eslint/no-plusplus': 'off',
        'unicorn/consistent-assert': 'off',
        // `describe` and `it` are callbacks of their own.
        'eslint/max-nested-callbacks': ['error', 5],
      },
    },
  ],
});
