/** The type of the `@arbol-ai/nube/oxfmt` preset. */
import type { defineConfig } from 'oxfmt';

/**
 * The Nube oxfmt preset; its `ignorePatterns` are always present, to extend them.
 *
 * @deprecated The next major version removes it. Write lint and format in `bunfig.toml`: see
 *   [Move from the presets](https://github.com/getarbol/nube/blob/main/docs/guides/lint-and-format.md#move-from-the-presets).
 */
declare const config: ReturnType<typeof defineConfig> & { ignorePatterns: string[] };
// eslint-disable-next-line @typescript-eslint/no-deprecated -- the module has nothing else to export.
export default config;
