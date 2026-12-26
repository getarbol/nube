/** An address that came from outside the code is followed only as a page of this site. */
import { describe, expect, it } from 'vite-plus/test';

import { localPath } from '../../src/client';

const SITE = 'https://notebook.example.com';

describe('localPath', () => {
  it('answers the page an address of this site names, with its query and its fragment', () => {
    for (const page of ['/', '/notes', '/notes/7?tab=files&q=a%2Fb#last', '/notes?next=/other', '/años']) {
      expect(new URL(localPath(page), SITE).href).toBe(new URL(page, SITE).href);
    }
  });

  it('answers the first page for what names no page of this site', () => {
    const others = [undefined, null, 7, {}, '', 'notes', `${SITE}/notes`, 'https://other.example.com/notes'];
    expect(new Set(others.map((address) => localPath(address)))).toEqual(new Set(['/']));
  });

  it('answers an address of this site however the one it takes begins', () => {
    const marks = ['/', '\\', '.', ':', '@', '%2f', '\t', 'x'];
    const pairs = marks.flatMap((first) => marks.map((second) => first + second));
    const addresses = pairs.flatMap((start) => pairs.map((end) => `${start}${end}other.example.com/notes`));
    expect(addresses.filter((address) => new URL(localPath(address), SITE).origin !== SITE)).toEqual([]);
  });
});
