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
    // Keep the established lint policy; TypeScript checks every workspace through the root check task.
    options: { typeAware: false },
  },
});
