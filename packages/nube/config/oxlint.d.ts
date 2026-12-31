/** The type of the `@arbol-ai/nube/oxlint` preset. */
import type { defineConfig } from 'oxlint';

/**
 * The Nube oxlint preset; its `ignorePatterns` are always present, to repeat them when extending.
 *
 * @deprecated The next major version removes it. Write lint and format in `bunfig.toml`: see
 *   [Move from the presets](https://github.com/getarbol/nube/blob/main/docs/guides/lint-and-format.md#move-from-the-presets).
 */
declare const config: ReturnType<typeof defineConfig> & { ignorePatterns: string[] };
// eslint-disable-next-line @typescript-eslint/no-deprecated -- the module has nothing else to export.
export default config;
