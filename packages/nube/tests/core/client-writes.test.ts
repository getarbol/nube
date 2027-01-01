import { expect, it, onTestFinished } from 'bun:test';

/**
 * What a write of the browser client refreshes: the page keeps its own callbacks, and the lists it changes
 * are asked again.
 */
import { MutationCache, MutationObserver, QueryClient, QueryObserver } from '@tanstack/react-query';

import { defineHandler, t } from '../../src';
import { createApiClient, refreshAfterWrite } from '../../src/client';
import type { ClientRoute } from '../../src/client';
import { known, NoteId } from '../ids';

const renameNote = defineHandler({
  description: 'Rename a note.',
  permissions: false,
  input: { noteId: NoteId.schema, label: t.String() },
  output: { label: t.String() },
  handler: ({ input }) => ({ label: input.label }),
});
const contract = {
  base: '/api',
  problems: {},
  groups: {
    notes: {
      rename: {
        name: 'renameNote',
        method: 'PATCH',
        path: '/v1/notes/{noteId}',
        input: { type: 'object', properties: { noteId: {}, label: {} } },
        invalidates: ['folders'],
        errors: [],
        effect: 'write',
      },
    },
  },
} as const;
interface Api {
  notes: {
    rename: ClientRoute<typeof renameNote, (typeof contract)['groups']['notes']['rename']>['method'];
  };
}

/** A page that shows three groups of reads and renames a note, and what happens in it, in order. */
const page = async (answer: () => Response, reread: () => Promise<undefined> = async () => undefined) => {
  const events: string[] = [];
  const api = createApiClient<Api>(contract, {
    origin: 'https://notes.example.test',
    getAccessToken: () => Promise.resolve('token'),
    fetch: async () => answer(),
  });
  const queryClient = new QueryClient({ mutationCache: new MutationCache({ onSettled: refreshAfterWrite }) });
  const shown = ['notes', 'folders', 'people'].map(async (group) => {
    const observer = new QueryObserver(queryClient, {
      queryKey: [group, 'list'],
      queryFn: async () => {
        if (events.includes('shown')) {
          await reread();
        }
        events.push(`read ${group}`);
        return group;
      },
    });
    onTestFinished(observer.subscribe(() => undefined));
    await queryClient.query({ queryKey: [group, 'list'], staleTime: 'static' });
  });
  await Promise.all(shown);
  events.splice(0, events.length, 'shown');
  const write = new MutationObserver(queryClient, {
    ...api.notes.rename.mutationOptions(),
    onSuccess: ({ label }) => events.push(`renamed to ${label}`),
    onError: ({ status }) => events.push(`refused with ${status}`),
  });
  return { events, write };
};

it("runs the page's own onSuccess, and then asks again for its group and for those the route names", async () => {
  const { events, write } = await page(() => Response.json({ label: 'Milk' }));
  await write.mutate({ noteId: known.note(1), label: 'Milk' });
  expect(events).toEqual(['shown', 'renamed to Milk', 'read notes', 'read folders']);
});

it('asks again after a failure too, and shows it without waiting for the answer', async () => {
  const { promise: arriving, resolve: arrive } = Promise.withResolvers<undefined>();
  const problem = { type: 'about:blank', title: 'Try later.', code: 'UPSTREAM_UNAVAILABLE' };
  const { events, write } = await page(
    () => Response.json(problem, { status: 503, headers: { 'content-type': 'application/problem+json' } }),
    () => arriving,
  );
  await expect(write.mutate({ noteId: known.note(1), label: 'Milk' })).rejects.toMatchObject({ status: 503 });
  expect(write.getCurrentResult().isError).toBe(true);
  expect(events).toEqual(['shown', 'refused with 503']);
  arrive(undefined);
  await expect.poll(() => events).toEqual(['shown', 'refused with 503', 'read notes', 'read folders']);
});
