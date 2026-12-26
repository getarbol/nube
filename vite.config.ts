import { defineConfig } from 'vite-plus';

import fmt from './packages/nube/config/oxfmt.js';
import preset from './packages/nube/config/oxlint.js';

export default defineConfig({
  fmt,
  lint: {
    extends: [preset],
    ignorePatterns: preset.ignorePatterns,
    overrides: [
      {
        // HL7 and schema.org name these: a resource called ValueSet, a "todo" in a definition, one entry with all of them.
        files: ['packages/nube/src/{fhir/index.ts,fhir/r4/**,schema-org/index.ts,schema-org/vocabulary/**}'],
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
