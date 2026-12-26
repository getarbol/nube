/** A page left open while a deployment replaced the files of its version. */

/** What a build writes in `index.html` to name its files: the entry, and the import map of the others. `vp dev` has neither. */
const BUILT = 'script[type="module"][src^="/assets/"], script[type="importmap"]';

/** The files of its version that a page names, one name for each and the whole map as another. */
const filesNamedIn = (page: Document): string[] =>
  [...page.querySelectorAll(BUILT)].map((script) => script.getAttribute('src') ?? script.textContent);

/** Loads the app again when the site now names files that this page was not opened with. */
const compareWithTheSite = async (): Promise<void> => {
  const answer = await fetch('/', { cache: 'no-cache' });
  if (!answer.ok) {
    return;
  }
  const opened = filesNamedIn(document);
  const current = filesNamedIn(new DOMParser().parseFromString(await answer.text(), 'text/html'));
  if (current.some((name) => !opened.includes(name))) {
    location.reload();
  }
};

/**
 * Loads the app again, at the same address, when a page failed because a deployment replaced the version it runs, whose files are
 * gone. In the current version, or when the site does not answer, it does nothing and the error stays in view.
 *
 * Give it to the router as `defaultOnCatch`, beside a `defaultErrorComponent`: the page that failed has left the screen by then, so
 * nothing written in it is lost. Call it also where you catch an `import()` of your own.
 *
 * @see [docs/guides/web-apps.md](https://github.com/getarbol/nube/blob/main/docs/guides/web-apps.md#a-page-left-open-during-a-deployment)
 */
export const reloadIfReplaced = (): void => {
  // Without an answer nothing says that the version changed, and the page already shows its error.
  compareWithTheSite().catch(() => undefined);
};
