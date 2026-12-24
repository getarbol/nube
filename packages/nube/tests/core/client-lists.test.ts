/**
 * The browser client's list pages: each next page starts after the last item's id, while `hasMore` is true.
 */
import { InfiniteQueryObserver, QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vite-plus/test';

import { clientFor } from '../../src/client';

const greetings = Array.from({ length: 5 }, (_, index) => ({ id: `greeting_${5 - index}` }));

/** A list service over `greetings`, newest first, that records the query of every request. */
const listService =
  (asked: URLSearchParams[]): typeof fetch =>
  async (url) => {
    const query = new URL(String(url)).searchParams;
    asked.push(query);
    const limit = Number(query.get('limit') ?? 2);
    const after = query.get('startingAfter');
    const start = after ? greetings.findIndex(({ id }) => id === after) + 1 : 0;
    const page = greetings.slice(start, start + limit);
    const body = { object: 'list', data: page, hasMore: start + limit < greetings.length };
    return Response.json(body);
  };

const contract = {
  base: '/api',
  problems: {},
  groups: {
    greetings: {
      list: {
        name: 'listGreetings',
        method: 'GET',
        path: '/v1/greetings',
        input: { type: 'object', properties: {} },
        invalidates: [],
        errors: [],
        effect: 'read',
      },
    },
  },
} as const;

describe('infiniteQueryOptions', () => {
  it('asks each next page after the last id and stops when hasMore is false', async () => {
    const asked: URLSearchParams[] = [];
    const queryClient = new QueryClient();
    // oxlint-disable-next-line typescript/no-explicit-any -- the test stands in for an application's generated types.
    const api = clientFor<any>()(contract, {
      origin: 'https://service.test',
      getAccessToken: () => Promise.resolve('token'),
      fetch: listService(asked),
    }) as unknown as {
      greetings: { list: { infiniteQueryOptions: (input: { limit: number }) => never } };
    };
    const observer = new InfiniteQueryObserver(
      queryClient,
      api.greetings.list.infiniteQueryOptions({ limit: 2 })
    );
    await observer.refetch();
    while (observer.getCurrentResult().hasNextPage) {
      // oxlint-disable-next-line no-await-in-loop -- each page asks after the one before it.
      await observer.fetchNextPage();
    }
    const loaded = observer.getCurrentResult().data as unknown as { pages: { data: { id: string }[] }[] };
    expect(loaded.pages.flatMap((page) => page.data.map(({ id }) => id))).toEqual([
      'greeting_5',
      'greeting_4',
      'greeting_3',
      'greeting_2',
      'greeting_1',
    ]);
    expect(asked.map((query) => query.get('startingAfter'))).toEqual([null, 'greeting_4', 'greeting_2']);
  });
});

it('gives the fields to correct of any error that lists them', async () => {
  const problem = {
    type: 'urn:nube:problem:greetings:incomplete',
    status: 422,
    title: 'Not complete.',
    retryable: false,
  };
  // oxlint-disable-next-line typescript/no-explicit-any -- the test stands in for an application's generated types.
  const api = clientFor<any>()(
    { ...contract, problems: { GREETING_INCOMPLETE: problem } },
    {
      origin: 'https://service.test',
      getAccessToken: () => Promise.resolve('token'),
      fetch: async () =>
        Response.json(
          {
            ...problem,
            code: 'GREETING_INCOMPLETE',
            errors: [{ pointer: '/text', detail: 'Write one.', code: 'REQUIRED' }],
          },
          { status: 422, headers: { 'content-type': 'application/problem+json' } }
        ),
    }
  ) as unknown as { greetings: { list: (input: object) => Promise<unknown> } };
  await expect(api.greetings.list({})).rejects.toMatchObject({
    code: 'GREETING_INCOMPLETE',
    issues: [{ path: ['text'], pointer: '/text', detail: 'Write one.', code: 'REQUIRED' }],
  });
});

describe('a read that fails', () => {
  /** How many requests a query makes of a service that always answers this problem. */
  const requests = async (code: string, status: number) => {
    let asked = 0;
    const problem = {
      type: `urn:nube:problem:${code}`,
      status,
      title: 'Not now.',
      retryable: status === 503,
    };
    // oxlint-disable-next-line typescript/no-explicit-any -- the test stands in for an application's generated types.
    const api = clientFor<any>()(
      { ...contract, problems: { [code]: problem } },
      {
        origin: 'https://service.test',
        getAccessToken: () => Promise.resolve('token'),
        fetch: async () => {
          asked += 1;
          return Response.json(
            { ...problem, code },
            { status, headers: { 'content-type': 'application/problem+json' } }
          );
        },
      }
    ) as unknown as { greetings: { list: { queryOptions: (input: object) => never } } };
    const options = { ...(api.greetings.list.queryOptions({}) as object), retryDelay: 0 } as never;
    await new QueryClient().fetchQuery(options).catch(() => undefined);
    return asked;
  };

  it('is asked once more when it may succeed later, and never when it was refused', async () => {
    expect(await requests('UPSTREAM_UNAVAILABLE', 503)).toBe(2);
    expect(await requests('NOT_FOUND', 404)).toBe(1);
  });
});
