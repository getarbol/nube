/** The Node.js a project builds on. */
import { describe, expect, it } from 'vite-plus/test';

import { checkNode } from '../../src/tooling/node';

describe('the Node.js of a build', () => {
  it('names the version that has no Temporal, and the file that sets another', () => {
    expect(() => checkNode('v24.22.1', false)).toThrow(
      /26\.12 or later, and this is v24\.22\.1.*\.node-version/
    );
  });

  it('takes one that has it', () => {
    expect(() => checkNode()).not.toThrow();
  });
});
