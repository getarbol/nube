import { expect, it } from 'bun:test';
import { fileURLToPath } from 'node:url';

import { build } from 'vite';
import type { Rolldown } from 'vite';

const root = fileURLToPath(new URL('../..', import.meta.url));

/** What Chrome 116, Firefox 124 or Safari 17.4 lacks, where lint asks for it or an agent may write it. */
const NEWER =
  /Promise\.(?:try|withResolvers)|\.groupBy\(|Array\.fromAsync|(?:from|to)(?:Base64|Hex)\(|RegExp\.escape|URL\.parse|Temporal\./v;

it.each(['client/index.ts', 'react/index.tsx', 'auth0/react.ts', 'clerk/react.ts', 'workos/react.ts'])(
  'keeps %s to what the browsers of the guide have',
  async (entry) => {
    const { output } = (await build({
      root,
      configFile: false,
      logLevel: 'silent',
      build: {
        write: false,
        minify: false,
        // The packages answer for their own browsers.
        rollupOptions: { input: `src/${entry}`, preserveEntrySignatures: 'strict', external: /^[@a-z]/v },
      },
    })) as Rolldown.RolldownOutput;
    const [{ code }] = output;
    expect(code).toContain('AbortSignal.timeout');
    expect(code).not.toMatch(NEWER);
  },
);
