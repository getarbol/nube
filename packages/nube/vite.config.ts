/**
 * The package's tasks and its build: tsdown, through `vp pack`, bundles each entry into one ESM file and one
 * declaration file under dist/, with the code that several entries share in chunks.
 */
import { defineConfig } from 'vite-plus';

/** Every public entry, at the dist path its package.json export names. */
const entries = {
  index: 'src/index.ts',
  'schemas/index': 'src/schemas/index.ts',
  errors: 'src/core/errors/errors.ts',
  'standard-errors': 'src/core/errors/standard.ts',
  'body/index': 'src/body/index.ts',
  'client/index': 'src/client/index.ts',
  'access/authzen': 'src/access/authzen.ts',

  'api-key/index': 'src/api-key/index.ts',
  'auth-jwt/index': 'src/auth-jwt/index.ts',
  'auth0/index': 'src/auth0/index.ts',
  'auth0/react': 'src/auth0/react.ts',
  'clerk/index': 'src/clerk/index.ts',
  'clerk/react': 'src/clerk/react.ts',
  'cors/index': 'src/cors/index.ts',
  'encryption/index': 'src/encryption/index.ts',
  'fetch/index': 'src/fetch/index.ts',
  'files/index': 'src/files/index.ts',
  'portal/index': 'src/portal/index.ts',
  'react/index': 'src/react/index.tsx',
  'webhook/index': 'src/webhook/index.ts',
  'workos/index': 'src/workos/index.ts',
  'workos/react': 'src/workos/react.ts',
  'http-paths': 'src/core/http/paths.ts',
  names: 'src/core/tools/names.ts',
  'workers/runtime': 'src/workers/runtime.ts',
  'mcp/index': 'src/mcp/index.ts',
  'mcp/tasks': 'src/mcp/tasks.ts',
  'mcp/oauth': 'src/mcp/oauth.ts',
  'capture/index': 'src/capture/index.ts',
  'meter/index': 'src/meter/index.ts',
  'testing/index': 'src/testing/index.ts',
  'project/index': 'src/project/index.ts',
  'bind/index': 'src/bind/index.ts',
  'config/index': 'src/config/index.ts',
};

/**
 * One build of every entry, so a module shared by several entries is emitted once, in a chunk they
 * all import: its state (TypeBox's settings and formats, schema symbols) exists
 * once. Chunks are split by the entries that use them, so no entry loads code it does not use, and the
 * browser entries never load a chunk that imports node:, cloudflare:, pg or the MCP SDK.
 */
export default defineConfig({
  // The package's tasks, which `vp run` caches by the files each one reads: an unchanged build replays its
  // dist/ instead of packing again.
  run: {
    tasks: {
      build: { command: 'vp pack', cache: { input: [{ auto: true }, '!dist/**'] } },
      // A project registers its names for a whole program, so the one with names is checked apart.
      typecheck: 'tsc --noEmit && tsc --noEmit -p tests/types',
      // Never part of `verify`: CI builds and checks without running tests.
      test: { command: 'vp test run', cache: false },
    },
  },
  pack: {
    entry: {
      ...entries,
      'tooling/cli': 'src/tooling/cli.ts',
      'tooling/agent-skills': 'src/tooling/skills.ts',
      // What a project's tests resolve `cloudflare:workers` to, by its path beside the config entry.
      'config/cloudflare-workers': 'src/config/cloudflare-workers.ts',
    },
    format: 'esm',
    platform: 'neutral',
    target: 'es2026',
    outDir: 'dist',
    fixedExtension: false,
    sourcemap: false,
    minify: false,
    deps: {
      // Built-ins and the Workers runtime stay imports, like the dependencies and peers, and so do the lint and
      // format presets the config entry loads by the package's own name: they ship as they are, in config/.
      neverBundle: [/^node:/, /^cloudflare:/, /^@arbol-ai\/nube\/ox(?:lint|fmt)$/],
      // Nothing from node_modules is bundled, and the output imports nothing the package does not declare.
      onlyBundle: [],
      onlyImport: [
        '@auth0/auth0-spa-js',
        '@clerk/shared',
        '@modelcontextprotocol/client',
        '@modelcontextprotocol/server',
        '@scalar/openapi-parser',
        'ajv-formats',
        '@tanstack/react-query',
        '@workos-inc/authkit-js',
        /^react(?:\/|$)/,
        'rou3',
        'standardwebhooks',
        'tough-cookie',
        'typebox',
        'vite',
        /^vite-plus(?:\/|$)/,
        '@vitejs/plugin-react',
        '@cloudflare/vite-plugin',
        '@tanstack/router-plugin',
        /^@tanstack\/router-plugin\//,
        '@tanstack/router-generator',
        'cf',
        'jose',
        // The lint and format presets, which the config entry loads by the package's own name.
        '@arbol-ai/nube',
        /^node:/,
        /^cloudflare:/,
      ],
    },
    dts: {
      generator: 'tsgo',
      tsconfig: 'tsconfig.release.json',
      // The CLI is a binary and the stand-in a module resolved by path: neither gets declarations.
      entry: Object.values(entries),
    },
    outputOptions: {
      // Entries keep their export paths; the shared chunks they import live apart.
      chunkFileNames: 'chunks/[name]-[hash].js',
      codeSplitting: {
        // Declarations used by two or more entries share one file, so a class with a private member
        // (ApplicationBuilder) is a single declaration for every entry. The Workers and project ones,
        // which name `cloudflare:workers` and the Workers globals, share another, the plugins', which name
        // Vite and cf, a third, and the browser's, which name React, a fourth: an entry that needs none of
        // those, the root among them, never loads them.
        groups: [
          { name: 'react-types.d', test: /[\\/]react(?:[\\/].*)?\.d\.ts$/, minShareCount: 2, priority: 4 },
          {
            name: 'types.d',
            test: /^(?!.*[\\/](?:workers|project|config|tooling)[\\/.]).*\.d\.ts$/,
            minShareCount: 2,
            priority: 3,
          },
          {
            name: 'workers-types.d',
            test: /^(?!.*[\\/](?:config|tooling)[\\/]).*\.d\.ts$/,
            minShareCount: 2,
            priority: 2,
          },
          // A group takes what its modules import with them, so the plugins' come after the ones they share.
          { name: 'plugin-types.d', test: /\.d\.ts$/, minShareCount: 2, priority: 1 },
        ],
      },
    },
  },
});
