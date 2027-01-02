/** What `nube check` finds in a contract: names a project keeps to itself, and what it leaves undescribed. */
import { expect, it } from 'bun:test';

import { t } from '../../src';
import type { OperationShape } from '../../src/core/application/manifest';
import { withTaskOperations } from '../../src/core/execution/tasks';
import { findNames, undescribed } from '../../src/tooling/project-check';

it('finds a private name in the prose, the values and the fields of a contract', () => {
  const names = ['acme', 'Acme Cloud', 'x-acme-key'];
  const described = t.Object({ id: t.String({ description: 'The number Acme Cloud gave it.' }) });
  expect(findNames(described, names)).toEqual(['acme', 'Acme Cloud']);
  expect(findNames({ provider: t.Literal('acme') }, names)).toEqual(['acme']);
  expect(findNames(t.Object({ acmeId: t.String() }), names)).toEqual(['acme']);
  expect(findNames({ code: 'ACME_UNAVAILABLE' }, names)).toEqual(['acme']);
  expect(findNames({ message: 'Send it in x-acme-key.' }, names)).toEqual(['acme', 'x-acme-key']);
});

it('leaves alone a word that only holds the name, and a contract with nothing to keep', () => {
  expect(findNames({ description: 'A record and its metadata.' }, ['meta', 'cord'])).toEqual([]);
  expect(findNames({ description: 'Paid (a.b) twice.' }, ['a+b', '(a'])).toEqual(['(a']);
  expect(findNames({ description: 'Acme' }, [])).toEqual([]);
  expect(findNames(undefined, ['acme'])).toEqual([]);
});

it('asks for the description of every field, unless the operation says that they go undescribed', () => {
  const contract = {
    description: 'Find a note.',
    input: t.Object({ query: t.String() }),
    output: t.Object({ note: t.Object({ id: t.String() }, { description: 'The note.' }) }),
  } as unknown as OperationShape;
  expect(undescribed(contract)).toBe(
    'describe input.query, output.note.id. A contract whose texts must not change states undescribedFields: true.',
  );
  expect(undescribed({ ...contract, undescribedFields: true })).toBeUndefined();
  const events = t.Object({ step: t.String() });
  expect(undescribed({ ...contract, events })).toMatch(
    /^describe input.query, output.note.id, events.step\./v,
  );
});

it('finds every field described in the task routes, which a project cannot describe itself', () => {
  const exportNotes = { scope: 'notes:notes:write', task: true } as unknown as OperationShape;
  const operations: Record<string, OperationShape> = withTaskOperations({ exportNotes }, 'notes');
  const { getOperationTask, cancelOperationTask } = operations;
  expect([getOperationTask, cancelOperationTask].map((task) => task && undescribed(task))).toEqual([
    undefined,
    undefined,
  ]);
});
