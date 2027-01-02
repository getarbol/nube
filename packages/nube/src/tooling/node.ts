/** The Node.js that `nube` and a project's build run on. */
import { refuse } from '../core/internal/checks';

/**
 * Refuses a Node.js without `Temporal`, by name. Without this the build fails later over something else, such
 * as a `compatibilityDate` that is right.
 */
export const checkNode = (version: string = process.version, temporal = 'Temporal' in globalThis): void => {
  refuse(
    !temporal,
    `Nube needs Node.js 26.12 or later, and this is ${version}. Write 26.15.1 in .node-version, beside nube.config.ts: Cloudflare builds on that one.`,
  );
};
