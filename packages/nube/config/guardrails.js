/** Builds the Vite+ preset from the same portable rules that new Bun projects receive. */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const preset = JSON.parse(
  readFileSync(new URL('../templates/project/bun-lint.json.template', import.meta.url), 'utf-8')
);
const [syntax] = preset.extends;

/** Old Vite+ projects keep the Ultracite core they installed and Nube's Worker and tenant rules. */
export const withNubeRules = (core = syntax) => ({
  ...preset,
  extends: [core],
  jsPlugins: [fileURLToPath(new URL('oxlint-plugin.js', import.meta.url))],
  ignorePatterns: [...core.ignorePatterns, ...preset.ignorePatterns.slice(syntax.ignorePatterns.length)],
});
