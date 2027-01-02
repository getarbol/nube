import { afterEach, expect, it, mock } from 'bun:test';

import { verifyIntegration } from '@arbol-ai/nube/testing';

import { cases } from './examples';

afterEach(() => {
  mock.restore();
});

it('answers as every integration does', async () => {
  await verifyIntegration(cases);
});

it('gives a place in the answer to every field that the portal shows', async () => {
  const { active } = cases;
  const answer = typeof active === 'function' ? await (await (await active()).ask()).json() : undefined;
  expect(answer).toMatchObject({ object: 'affiliation' });
  // A title that is here is in no table: give it a field, or a detail of its own.
  expect(answer).not.toHaveProperty('customFields');
});
