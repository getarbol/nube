/** What a Worker or a page carries for one schema of an entry that has hundreds: that schema, and none of the others. */
import { build } from 'vite';
import type { Rollup } from 'vite';
import { expect, it } from 'vite-plus/test';

const root = new URL('../..', import.meta.url).pathname;

/** The characters of a minified bundle that uses one export of a built entry. */
const sizeOf = async (entry: string, name: string): Promise<number> => {
  const built = (await build({
    root,
    configFile: false,
    logLevel: 'silent',
    build: {
      write: false,
      minify: true,
      rollupOptions: { input: 'only.js', preserveEntrySignatures: 'strict' },
    },
    plugins: [
      {
        name: 'only',
        resolveId: (id) => (id === 'only.js' ? `${root}only.js` : null),
        load: (id) =>
          id === `${root}only.js` ? `export { ${name} } from './dist/${entry}/index.js';` : null,
      },
    ],
  })) as Rollup.RollupOutput;
  return built.output[0].code.length;
};

it.each([
  ['fhir', 'CUPS', 3000],
  ['fhir', 'resourceFrom', 65_000],
  ['fhir', 'ColombianDocument', 6000],
  ['fhir', 'UsDocument', 8000],
  ['fhir', 'Diagnosis', 10_000],
  ['fhir', 'Patient', 30_000],
  ['schemas', 'Uuid', 5000],
  ['schemas', 'AffiliationStatus', 8000],
  ['schemas', 'payerMapping', 65_000],
  ['schemas', 'List', 7000],
])('%s: a bundle that uses %s alone has at most %i characters', async (entry, name, most) => {
  const size = await sizeOf(entry, name);
  expect(size).toBeGreaterThan(50);
  expect(size).toBeLessThan(most);
});
