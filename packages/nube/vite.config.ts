/**
 * The package's tasks and its build: tsdown, through `vp pack`, bundles each entry into one ESM file and one
 * declaration file under dist/, with the code that several entries share in chunks.
 */
import { defineConfig } from 'vite-plus';
import type { Plugin } from 'vite-plus';

/**
 * What makes a schema, a kind of id or a catalog, and does nothing else. The build adds `$1` to a name that a
 * chunk has twice.
 */
const PURE =
  /^(?:Type(?:\$\d+)?\.\w+|Memory\.Update|define(?:Id|Errors|Profile|Document|Extension|CodeSystem|CodeList)|catalog|element|backbone|(?:domain|base)Resource|fhirObject|defineCodes|documentTypes|createDocumentSchema|fixed|sayAll|text|day|one|many|itself|named|diagnosisCoding)(?:\$\d+)?$/v;

/** The part of a syntax tree this file reads. */
interface Node {
  readonly type: string;
  readonly start: number;
  readonly end: number;
  readonly callee?: Node;
}

/** Whether a value of a syntax tree is a node of it. */
const isNode = (value: unknown): value is Node =>
  typeof value === 'object' && value !== null && typeof (value as Node).type === 'string';

/**
 * Where a module makes something as it loads: the calls of `PURE` outside any function, which run when
 * called.
 */
const pureCalls = (node: Node, code: string): number[] => {
  if (node.type.includes('Function')) {
    return [];
  }
  const isPure =
    node.type === 'CallExpression' &&
    node.callee &&
    PURE.test(code.slice(node.callee.start, node.callee.end));
  const within = Object.values(node)
    .flat()
    .filter(isNode)
    .flatMap((held) => pureCalls(held, code));
  return isPure ? [node.start, ...within] : within;
};

/**
 * Marks each schema that the package makes as it loads, so a bundler leaves out those nothing uses: a page
 * that reads one schema of `/schemas` carries neither the others nor the parts of TypeBox that only they
 * need.
 */
const markPure: Plugin = {
  name: 'mark-pure',
  renderChunk(code, { fileName }) {
    if (!fileName.endsWith('.js')) {
      return null;
    }
    const starts = pureCalls(this.parse(code) as unknown as Node, code).toSorted((one, other) => one - other);
    const ends = [...starts.slice(1), code.length];
    return (
      code.slice(0, starts[0]) +
      starts.map((start, index) => `/* @__PURE__ */ ${code.slice(start, ends[index])}`).join('')
    );
  },
};

/** Every public entry, at the dist path its package.json export names. */
const entries = {
  index: 'src/index.ts',
  'schemas/index': 'src/schemas/index.ts',
  errors: 'src/core/errors/errors.ts',
  'body/index': 'src/body/index.ts',
  'client/index': 'src/client/index.ts',

  'api-key/index': 'src/api-key/index.ts',
  'auth-jwt/index': 'src/auth-jwt/index.ts',
  'auth0/index': 'src/auth0/index.ts',
  'auth0/react': 'src/auth0/react.ts',
  'autumn/index': 'src/autumn/index.ts',
  'clerk/index': 'src/clerk/index.ts',
  'clerk/react': 'src/clerk/react.ts',
  'cors/index': 'src/cors/index.ts',
  'encryption/index': 'src/encryption/index.ts',
  'fetch/index': 'src/fetch/index.ts',
  'fhir/index': 'src/fhir/index.ts',
  'fhir/colombia': 'src/fhir/guides/colombia.ts',
  'fhir/international': 'src/fhir/guides/international.ts',
  'fhir/united-states': 'src/fhir/guides/united-states.ts',
  'files/index': 'src/files/index.ts',
  'phone/index': 'src/phone/index.ts',
  'portal/index': 'src/portal/index.ts',
  'react/index': 'src/react/index.tsx',
  'webhook/index': 'src/webhook/index.ts',
  'workos/index': 'src/workos/index.ts',
  'workos/react': 'src/workos/react.ts',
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
 * One build of every entry, so a module shared by several entries is emitted once, in a chunk they all
 * import: its state (TypeBox's settings and formats, schema symbols) exists once. Chunks are split by the
 * entries that use them, so no entry loads code it does not use, and the browser entries never load a chunk
 * that imports node:, cloudflare:, pg or the MCP SDK.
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
      test: { command: 'bun test --isolate ./tests', cache: false },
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
    plugins: [markPure],
    deps: {
      // Built-ins and the Workers runtime stay imports, like the dependencies and peers, and so do the lint and
      // format presets the config entry loads by the package's own name: they ship as they are, in config/.
      neverBundle: [/^node:/v, /^cloudflare:/v, /^@arbol-ai\/nube\/ox(?:lint|fmt)$/v],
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
        /^react(?:\/|$)/v,
        'libphonenumber-js',
        'rou3',
        'standardwebhooks',
        'tough-cookie',
        'typebox',
        'vite',
        /^vite-plus(?:\/|$)/v,
        '@vitejs/plugin-react',
        '@cloudflare/vite-plugin',
        '@tanstack/router-plugin',
        /^@tanstack\/router-plugin\//v,
        '@tanstack/router-generator',
        'cf',
        'jose',
        // The types of FHIR, from `@types/fhir`.
        'fhir',
        // The lint and format presets, which the config entry loads by the package's own name.
        '@arbol-ai/nube',
        /^node:/v,
        /^cloudflare:/v,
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
          { name: 'react-types.d', test: /[\\\/]react(?:[\\\/].*)?\.d\.ts$/v, minShareCount: 2, priority: 4 },
          {
            name: 'types.d',
            test: /^(?!.*[\\\/](?:workers|project|config|tooling)[\\\/.]).*\.d\.ts$/v,
            minShareCount: 2,
            priority: 3,
          },
          {
            name: 'workers-types.d',
            test: /^(?!.*[\\\/](?:config|tooling)[\\\/]).*\.d\.ts$/v,
            minShareCount: 2,
            priority: 2,
          },
          // A group takes what its modules import with them, so the plugins' come after the ones they share.
          { name: 'plugin-types.d', test: /\.d\.ts$/v, minShareCount: 2, priority: 1 },
        ],
      },
    },
  },
});
