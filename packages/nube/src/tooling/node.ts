/** The Node.js that `nube` and a project's build run on. */

/**
 * Refuses a Node.js without `Temporal`, by name. Without this the build fails later over something else, such as a
 * `compatibilityDate` that is right.
 */
export const checkNode = (version: string = process.version, temporal = 'Temporal' in globalThis): void => {
  if (!temporal) {
    throw new TypeError(
      `Nube builds on Node.js 26.12 or later, and this is ${version}. Write 26.15.1 in a .node-version file beside nube.config.ts: Cloudflare's Workers Builds runs that one, and Node.js 24 without the file.`
    );
  }
};
