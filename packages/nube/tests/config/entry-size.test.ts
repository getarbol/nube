import { expect, it } from 'bun:test';

/**
 * What a Worker or a page carries for one schema of an entry that has hundreds: that schema, and none of the
 * others.
 */
import { build } from 'vite';
import type { Rolldown } from 'vite';

const root = new URL('../..', import.meta.url).pathname;

/** The characters of a minified bundle that uses one export of a built entry. */
const measureSize = async (entry: string, name: string): Promise<number> => {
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
        load: (id) => (id === `${root}only.js` ? `export { ${name} } from './dist/${entry}.js';` : null),
      },
    ],
  })) as Rolldown.RolldownOutput;
  return built.output[0].code.length;
};

// A guide checks what it writes, so alone it carries TypeBox's checks, which every application has.
it.each([
  ['fhir/index', 'Cups', 5000],
  ['fhir/index', 'readResource', 65_000],
  ['fhir/colombia', 'PatientRDA', 150_000],
  ['fhir/colombia', 'AmbulatoryRDA', 255_000],
  ['fhir/international', 'SummaryIPS', 240_000],
  ['fhir/united-states', 'UsCorePatient', 145_000],
  ['fhir/index', 'ColombianDocument', 6000],
  ['fhir/index', 'UsDocument', 8000],
  ['fhir/index', 'Diagnosis', 10_000],
  ['fhir/index', 'Patient', 30_000],
  ['phone/index', 'readPhone', 130_000],
  ['schemas/index', 'Uuid', 5000],
  ['schemas/index', 'AffiliationStatus', 8000],
  ['schemas/index', 'payerMapping', 66_000],
  ['schemas/index', 'List', 7000],
])('%s: a bundle that uses %s alone has at most %i characters', async (entry, name, most) => {
  const size = await measureSize(entry, name);
  expect(size).toBeGreaterThan(50);
  expect(size).toBeLessThan(most);
});
