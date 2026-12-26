/** The page of this site an address names, for one that the code did not write itself. */

/** Where an address is resolved to see whether it stays on its site: one that nobody has. */
const NOWHERE = 'https://local.invalid';

/**
 * An address of this site, such as `/notes/7?tab=files`, as it is, and `/` for anything else. Follow through it any address that came
 * from outside your code, such as the `returnTo` of a sign-in: `router.history.push(localPath(returnTo))`.
 */
export const localPath = (address: unknown): string => {
  if (typeof address !== 'string' || !address.startsWith('/')) {
    return '/';
  }
  try {
    const { hash, origin, pathname, search } = new URL(address, NOWHERE);
    // What this answers is read again by a browser, so its path has to begin as one of this site too.
    return origin === NOWHERE && !pathname.startsWith('//') ? pathname + search + hash : '/';
  } catch {
    return '/';
  }
};
