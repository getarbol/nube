/** Release planning against synthetic npm responses. No publish command or network access. */
import { describe, expect, it, vi } from 'vite-plus/test';

import { releasePlan } from '../../../../scripts/release';

const framework = { name: '@arbol-ai/nube', version: '1.0.0' };
const starter = { name: 'create-nube', version: '1.0.0' };
const packages = [framework, starter];
const notes = '## 1.0.0 - 2026-12-21\n\nFirst release.';

describe('release planning', () => {
  it('leaves unreleased, empty and other versions alone before contacting the registry', async () => {
    const lookup = vi.fn();
    for (const text of [
      '## Unreleased\nDraft.',
      '## 1.0.0 - date\n\n## Earlier releases\nOld.',
      '## 1.0.0-beta.1 - date\nBeta.',
    ]) {
      expect(await releasePlan(packages, text, lookup)).toMatchObject({ hasNotes: false, missing: [] });
    }
    expect(lookup).not.toHaveBeenCalled();
  });

  it('publishes the framework first and resumes a partial release without republishing it', async () => {
    const absent = async () => new Response(null, { status: 404 });
    expect((await releasePlan(packages, notes, absent)).missing).toEqual(packages);
    const lookup = vi.fn().mockResolvedValueOnce(Response.json(framework)).mockImplementation(absent);
    expect((await releasePlan(packages, notes, lookup)).missing).toEqual([starter]);
    expect(lookup).toHaveBeenCalledWith('https://registry.npmjs.org/%40arbol-ai%2Fnube/1.0.0');
    const both = vi
      .fn()
      .mockResolvedValueOnce(Response.json(framework))
      .mockResolvedValueOnce(Response.json(starter));
    expect(await releasePlan(packages, notes, both)).toMatchObject({ hasNotes: true, missing: [] });
  });

  it('stops on version disagreement, an unavailable registry or unexpected metadata', async () => {
    await expect(releasePlan([framework, { ...starter, version: '10.3.0' }], notes, vi.fn())).rejects.toThrow(
      'one version'
    );
    await expect(
      releasePlan(packages, notes, async () => new Response(null, { status: 503 }))
    ).rejects.toThrow('503');
    await expect(releasePlan(packages, notes, async () => Response.json(starter))).rejects.toThrow(
      'Unexpected'
    );
  });
});
