// @vitest-environment happy-dom
/** A page left open during a deployment loads the app again only when the site serves other files. */
import { beforeEach, describe, expect, it, vi } from 'bun:test';

import { reloadIfReplaced } from '../../src/client';
import { delay } from '../../src/core/internal/wait';

/**
 * An `index.html` as a build writes it: its entry and, when the project asks for one, the map of its other
 * files.
 */
const createPage = (entry: string, map = '') =>
  `${map && `<script type="importmap">${map}</script>`}<script type="module" src="${entry}"></script>`;
const [first, second] = ['/assets/index-1.js', '/assets/index-2.js'].map((entry) => createPage(entry));
const [notes, newNotes] = ['1', '2'].map((hash) =>
  createPage('/assets/index-1.js', `{"imports":{"notes":"/assets/notes-${hash}.js"}}`),
);

describe('reloadIfReplaced', () => {
  const reload = vi.fn();
  const site = vi.fn<typeof fetch>();
  /** A page fails in the app opened with one `index.html`, while the site answers what it says. */
  const failPage = (opened: string | undefined, answer: () => Promise<Response>) => {
    document.documentElement.innerHTML = `<head>${opened}</head>`;
    site.mockImplementationOnce(answer);
    reloadIfReplaced();
  };
  const answers =
    (page: string | undefined, status = 200) =>
    () =>
      Promise.resolve(new Response(page, { status }));

  beforeEach(() => {
    vi.spyOn(location, 'reload').mockImplementation(reload);
    vi.stubGlobal('fetch', site);
    reload.mockClear();
    site.mockClear();
  });

  it('loads the app again when the site names another entry, or another map', async () => {
    failPage(first, answers(second));
    await vi.waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
    failPage(notes, answers(newNotes));
    await vi.waitFor(() => expect(reload).toHaveBeenCalledTimes(2));
    // The copy the browser holds may be of the version that was replaced.
    expect(site).toHaveBeenCalledWith('/', { cache: 'no-cache' });
  });

  it('leaves the error in view when nothing says that the version was replaced', async () => {
    const cases: [opened: string | undefined, answer: () => Promise<Response>][] = [
      [notes, answers(notes)],
      // A page may have more than it was opened with.
      [`${first}${second}`, answers(first)],
      [first, answers(second, 503)],
      [first, answers('<p>Sign in to this network</p>')],
      [first, () => Promise.reject(new TypeError('Failed to fetch'))],
      // `vp dev` names a source file and when it changed.
      [createPage('/app/main.tsx?t=1'), answers(createPage('/app/main.tsx?t=2'))],
    ];
    for (const [opened, answer] of cases) {
      failPage(opened, answer);
      // Time enough to read and compare an answer held in memory.
      await delay(5);
    }
    expect(site).toHaveBeenCalledTimes(cases.length);
    expect(reload).not.toHaveBeenCalled();
  });
});
