/** A page left open while a deployment replaced the files of its version. */
import { unheard } from '../core/internal/wait';

/**
 * What a build writes in `index.html` to name its files: the entry, and the import map of the others. `vp
 * dev` has neither.
 */
const BUILT = 'script[type="module"][src^="/assets/"], script[type="importmap"]';

/** The files of its version that a page names, one name for each and the whole map as another. */
const readFileNames = (page: Document): string[] =>
  [...page.querySelectorAll(BUILT)].map((script) => script.getAttribute('src') ?? script.textContent);

/** Loads the app again when the site now names files that this page was not opened with. */
const compareWithTheSite = async (): Promise<void> => {
  const answer = await fetch('/', { cache: 'no-cache' });
  if (!answer.ok) {
    return;
  }
  const opened = readFileNames(document);
  const current = readFileNames(new DOMParser().parseFromString(await answer.text(), 'text/html'));
  if (current.some((name) => !opened.includes(name))) {
    location.reload();
  }
};

/**
 * Loads the app again when a page failed because a deployment replaced its files, and does nothing otherwise.
 * Give it to the router as `defaultOnCatch`, and call it where you catch an `import()` of your own.
 *
 * @see [docs/guides/web-apps.md](https://github.com/getarbol/nube/blob/main/docs/guides/web-apps.md#a-page-left-open-during-a-deployment)
 */
export const reloadIfReplaced = (): void => {
  // Without an answer nothing says that the version changed, and the page already shows its error.
  void unheard(compareWithTheSite());
};
