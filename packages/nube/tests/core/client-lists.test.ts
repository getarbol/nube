import { describe, expect, it } from 'bun:test';

/**
 * The browser client's lists: the pages read so far as one list, each after the last item's id while
 * `hasMore` is true, and the whole of a short one.
 */
import { InfiniteQueryObserver, QueryClient, skipToken } from '@tanstack/react-query';

import { defineHandler, List, ListQuery, t } from '../../src';
import { clientOf } from '../../src/client';
import type { ClientRoute } from '../../src/client';
import { GreetingId, known } from '../ids';

const greetings = Array.from({ length: 5 }, (_, index) => ({
  id: known.greeting(5 - index),
  object: 'greeting' as const,
}));
const ids = greetings.map(({ id }) => id);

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

const listGreetings = defineHandler({
  description: 'List the greetings.',
  permissions: false,
  input: ListQuery(GreetingId, {}, { maximum: 2 }),
  output: List(t.Object({ id: GreetingId.schema, object: GreetingId.object }, { $id: 'Greeting' })),
  handler: () => ({ object: 'list' as const, data: greetings, hasMore: false }),
});
const contract = {
  base: '/api',
  problems: {},
  groups: {
    greetings: {
      list: {
        name: 'listGreetings',
        method: 'GET',
        path: '/v1/greetings',
        input: {
          type: 'object',
          properties: { limit: { type: 'integer', maximum: 2, default: 2 }, startingAfter: {} },
        },
        invalidates: [],
        errors: [],
        effect: 'read',
      },
    },
  },
} as const;
interface Api {
  greetings: { list: ClientRoute<typeof listGreetings, typeof contract.groups.greetings.list>['method'] };
}
/** The client of a service, and a cache that asks nothing twice by itself. */
const pageOver = (service: typeof fetch) => ({
  queryClient: new QueryClient({ defaultOptions: { queries: { retryDelay: 0 } } }),
  api: clientOf<Api>(contract, {
    origin: 'https://service.test',
    getAccessToken: () => Promise.resolve('token'),
    fetch: service,
  }),
});

describe('infiniteQueryOptions', () => {
  it('asks each next page after the last id, stops when hasMore is false and gives one list', async () => {
    const asked: URLSearchParams[] = [];
    const { api, queryClient } = pageOver(listService(asked));
    const options = api.greetings.list.infiniteQueryOptions({ limit: 2 });
    const observer = new InfiniteQueryObserver(queryClient, options);
    await observer.refetch();
    expect(observer.getCurrentResult().data).toEqual(greetings.slice(0, 2));
    while (observer.getCurrentResult().hasNextPage) {
      // oxlint-disable-next-line no-await-in-loop -- each page asks after the one before it.
      await observer.fetchNextPage();
    }
    expect(observer.getCurrentResult().data).toEqual(greetings);
    expect(asked.map((query) => query.get('startingAfter'))).toEqual<unknown>([null, ids[1], ids[3]]);
    // The cache keeps the pages, which is what Query asks again.
    expect(queryClient.getQueryData(options.queryKey)?.pages).toHaveLength(3);
  });

  it('gives a loader or a click the same list, of as many pages as it asks', async () => {
    const { api, queryClient } = pageOver(listService([]));
    const options = api.greetings.list.infiniteQueryOptions({});
    expect(await queryClient.infiniteQuery({ ...options, pages: 2 })).toEqual(greetings.slice(0, 4));
    expect(await queryClient.infiniteQuery({ ...options, pages: 100 })).toEqual(greetings);
  });

  it('waits for its input, under the key its reads share', () => {
    const { api } = pageOver(listService([]));
    const waiting = api.greetings.list.infiniteQueryOptions(skipToken);
    expect(waiting.queryFn).toBe(skipToken);
    expect(api.greetings.list.infiniteQueryOptions({ limit: 1 }).queryKey).toEqual<unknown>([
      ...waiting.queryKey,
      { limit: 1 },
    ]);
    expect(api.greetings.list.allQueryOptions(skipToken).queryFn).toBe(skipToken);
  });
});

describe('allQueryOptions', () => {
  it('reads every page, as large as the route gives them', async () => {
    const asked: URLSearchParams[] = [];
    const { api, queryClient } = pageOver(listService(asked));
    expect(await queryClient.query(api.greetings.list.allQueryOptions({}))).toEqual(greetings);
    expect(asked.map((query) => query.get('limit'))).toEqual(['2', '2', '2']);
    // The size of the pages makes no other list.
    expect(
      await queryClient.query({ ...api.greetings.list.allQueryOptions({ limit: 1 }), staleTime: 'static' }),
    ).toBe<unknown>(queryClient.getQueryData(api.greetings.list.allQueryOptions({}).queryKey));
    expect(asked).toHaveLength(3);
  });

  it('refuses a list of more than 20 pages, once, and never gives a part of it', async () => {
    let asked = 0;
    const { api, queryClient } = pageOver(async () => {
      asked += 1;
      return Response.json({ object: 'list', data: [greetings[0]], hasMore: true });
    });
    await expect(queryClient.query(api.greetings.list.allQueryOptions({}))).rejects.toThrow(
      'listGreetings: a list of more than 20 pages is not read whole.',
    );
    expect(asked).toBe(20);
  });

  it('fails when a page fails', async () => {
    let asked = 0;
    const problem = { type: 'urn:nube:problem:not-found', status: 404, title: 'Gone.', retryable: false };
    const { api, queryClient } = pageOver(async () => {
      asked += 1;
      return asked === 1
        ? Response.json({ object: 'list', data: [greetings[0]], hasMore: true })
        : Response.json(
            { ...problem, code: 'NOT_FOUND' },
            { status: 404, headers: { 'content-type': 'application/problem+json' } },
          );
    });
    await expect(queryClient.query(api.greetings.list.allQueryOptions({}))).rejects.toMatchObject({
      status: 404,
    });
    expect(asked).toBe(2);
  });
});

it('gives the fields to correct of any error that lists them', async () => {
  const problem = {
    type: 'urn:nube:problem:greetings:incomplete',
    status: 422,
    title: 'Not complete.',
    retryable: false,
  };
  const api = clientOf<{ greetings: { list: (input: object) => Promise<unknown> } }>(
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
          { status: 422, headers: { 'content-type': 'application/problem+json' } },
        ),
    },
  );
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
    const api = clientOf<{ greetings: { list: { queryOptions: (input: object) => never } } }>(
      { ...contract, problems: { [code]: problem } },
      {
        origin: 'https://service.test',
        getAccessToken: () => Promise.resolve('token'),
        fetch: async () => {
          asked += 1;
          return Response.json(
            { ...problem, code },
            { status, headers: { 'content-type': 'application/problem+json' } },
          );
        },
      },
    );
    const options = { ...(api.greetings.list.queryOptions({}) as object), retryDelay: 0 } as never;
    await new QueryClient().query(options).catch(() => undefined);
    return asked;
  };

  it('is asked once more when it may succeed later, and never when it was refused', async () => {
    expect(await requests('UPSTREAM_UNAVAILABLE', 503)).toBe(2);
    expect(await requests('NOT_FOUND', 404)).toBe(1);
  });
});
