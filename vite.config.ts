import { defineConfig } from 'vite-plus';

import fmt from './packages/nube/config/oxfmt.js';
import preset from './packages/nube/config/oxlint.js';

export default defineConfig({
  fmt: {
    ...fmt,
    // Of what the scripts write out of HL7's definitions, a schema has each field in one line, and a guide wider ones.
    ignorePatterns: [...(fmt.ignorePatterns ?? []), 'packages/nube/src/fhir/r4/**'],
    overrides: [
      {
        files: ['packages/nube/src/fhir/guides/{colombia,international,united-states}.ts'],
        options: { printWidth: 180 },
      },
    ],
  },
  lint: {
    extends: [preset],
    ignorePatterns: preset.ignorePatterns,
    overrides: [
      {
        // HL7 names these: a resource called ValueSet, a "todo" in a definition, one entry with all of them.
        files: ['packages/nube/src/{fhir/index.ts,fhir/r4/**}'],
        rules: { 'nube/no-generic-name': 'off', 'no-warning-comments': 'off', 'oxc/no-barrel-file': 'off' },
      },
      {
        // The CLI and the build read the deployment environment in Node.
        files: ['packages/nube/src/{tooling,config}/**'],
        rules: { 'nube/no-fetch-redirect-error': 'off', 'no-restricted-properties': 'off' },
      },
      {
        // A folder of the core is two levels below src/, so a path that climbs twice leaves the core.
        files: ['packages/nube/src/core/**'],
        rules: {
          'no-restricted-imports': [
            'error',
            {
              patterns: [
                {
                  regex: String.raw`^\.\./\.\./`,
                  message: 'The core imports no entry: entries depend on it, never the other way round.',
                },
              ],
            },
          ],
        },
      },
    ],
  },
});
