/** What `nube check` finds in a contract: names a project keeps to itself. */
import { expect, it } from 'vite-plus/test';

import { t } from '../../src';
import { namesIn } from '../../src/tooling/project-check';

it('finds a private name in the prose, the values and the fields of a contract', () => {
  const names = ['acme', 'Acme Cloud', 'x-acme-key'];
  const described = t.Object({ id: t.String({ description: 'The number Acme Cloud gave it.' }) });
  expect(namesIn(described, names)).toEqual(['acme', 'Acme Cloud']);
  expect(namesIn({ provider: t.Literal('acme') }, names)).toEqual(['acme']);
  expect(namesIn(t.Object({ acmeId: t.String() }), names)).toEqual(['acme']);
  expect(namesIn({ code: 'ACME_UNAVAILABLE' }, names)).toEqual(['acme']);
  expect(namesIn({ message: 'Send it in x-acme-key.' }, names)).toEqual(['acme', 'x-acme-key']);
});

it('leaves alone a word that only holds the name, and a contract with nothing to keep', () => {
  expect(namesIn({ description: 'A record and its metadata.' }, ['meta', 'cord'])).toEqual([]);
  expect(namesIn({ description: 'Paid (a.b) twice.' }, ['a+b', '(a'])).toEqual(['(a']);
  expect(namesIn({ description: 'Acme' }, [])).toEqual([]);
  expect(namesIn(undefined, ['acme'])).toEqual([]);
});
