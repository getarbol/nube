/**
 * A list or a search of what another API answers, as that API pages: all at once, by id or by a cursor of its
 * own.
 */
import { afterEach, describe, expect, it, vi } from 'bun:test';

import {
  defineErrors,
  defineHandler,
  defineTool,
  List,
  ListLimit,
  ListQuery,
  nube,
  Nullable,
  SearchResult,
  sliceList,
  t,
  Timestamp,
} from '../../src';
import { bindRoute, bindTool } from '../../src/bind';
import { mcp } from '../../src/mcp';
import { createTestHandler } from '../../src/testing';

/** What Acme, an invented API, holds of each claim: the newest first. */
const held = Array.from({ length: 7 }, (_, index) => ({
  number: `CLM-${7 - index}`,
  sentAt: `2026-01-0${7 - index}T15:00:00Z`,
  payer: index === 0 ? { name: 'Payer' } : null,
}));
const numbers = held.map(({ number }) => number);
/** Acme's three ways of paging, each as its own documentation would have it. */
const acme = {
  everything: async () => held,
  byId: async (limit: number, after?: string, before?: string) => {
    const end = before === undefined ? held.length : numbers.indexOf(before);
    const start = before === undefined ? numbers.indexOf(after ?? '') + 1 : Math.max(0, end - limit);
    const claims = held.slice(start, Math.min(end, start + limit));
    return { data: claims, has_more: before === undefined ? start + limit < end : start > 0 };
  },
  byCursor: async (limit: number, cursor = '0', last: '' | null | undefined = null) => {
    const next = Number(cursor) + limit;
    return { items: held.slice(Number(cursor), next), next_cursor: next < held.length ? `${next}` : last };
  },
};

const ClaimId = t.String({ pattern: '^CLM-[0-9]+$', description: 'The number of a claim.' });
const Payer = t.Object({ object: t.Literal('payer'), name: t.String() }, { $id: 'Payer' });
const Claim = t.Object(
  { id: ClaimId, object: t.Literal('claim'), sentAt: Timestamp, payer: Nullable(Payer) },
  { $id: 'Claim' },
);
/** A claim with the names of this service, which leaves out what its schema says already. */
const presentClaim = ({ number, sentAt, payer }: (typeof held)[number]) => ({ id: number, sentAt, payer });

const CursorQuery = {
  limit: ListLimit(),
  page: t.Optional(t.String({ maxLength: 200, description: 'The nextPage of the page before.' })),
};
const contract = { description: 'List the claims.', permissions: ['billing:claims:read'] } as const;
const routes = {
  everything: defineHandler({
    ...contract,
    input: ListQuery(ClaimId),
    output: List(Claim),
    handler: async ({ input }) => {
      const claims = await acme.everything();
      return sliceList(claims.map(presentClaim), input);
    },
  }),
  'by-id': defineHandler({
    ...contract,
    input: ListQuery(ClaimId),
    output: List(Claim),
    handler: async ({ input }) => {
      const answer = await acme.byId(input.limit, input.startingAfter, input.endingBefore);
      return { data: answer.data.map(presentClaim), hasMore: answer.has_more };
    },
  }),
  'by-cursor': defineHandler({
    ...contract,
    input: CursorQuery,
    output: SearchResult(Claim),
    handler: async ({ input }) => {
      const answer = await acme.byCursor(input.limit, input.page);
      return { data: answer.items.map(presentClaim), nextPage: answer.next_cursor };
    },
  }),
  // Some APIs end with an empty cursor, and some with none.
  'empty-cursor': defineHandler({
    ...contract,
    input: CursorQuery,
    output: SearchResult(Claim),
    handler: async () => ({ data: [], nextPage: (await acme.byCursor(9, '0', '')).next_cursor }),
  }),
  'absent-cursor': defineHandler({
    ...contract,
    input: CursorQuery,
    output: SearchResult(Claim),
    handler: async () => ({ data: [], nextPage: (await acme.byCursor(9, '0', undefined)).next_cursor }),
  }),
  'list-of-rows': defineHandler({
    ...contract,
    input: ListQuery(ClaimId),
    output: List(Claim),
    handler: async ({ input }) => {
      const answer = await acme.byId(input.limit, input.startingAfter);
      return answer.data.map(presentClaim);
    },
  }),
  'search-of-rows': defineHandler({
    ...contract,
    input: CursorQuery,
    output: SearchResult(Claim),
    // @ts-expect-error -- rows alone do not say where the next page starts.
    handler: async () => held.map(presentClaim),
  }),
  'no-page': defineHandler({
    ...contract,
    output: List(Claim),
    // @ts-expect-error -- the input asks for no page.
    handler: async () => held.map(presentClaim),
  }),
  'no-more': defineHandler({
    ...contract,
    input: ListQuery(ClaimId),
    output: List(Claim),
    // @ts-expect-error -- `hasMore` is missing.
    handler: async () => ({ data: held.map(presentClaim) }),
  }),
  undeclared: defineHandler({
    ...contract,
    input: ListQuery(ClaimId),
    output: List(Claim),
    // @ts-expect-error -- `data.number`: what Acme holds, and the claim does not declare.
    handler: async () => ({ data: held.map((claim) => ({ ...claim, id: claim.number })), hasMore: false }),
  }),
};
const base = nube({
  name: 'billing',
  namespace: 'billing',
  title: 'Billing',
  version: '1',
  origin: 'https://billing.example.test',
  tokens: { issuer: 'https://issuer.example.test' },
  mcp: {},
  errors: defineErrors({}),
});
const bind = (path: keyof typeof routes) =>
  bindRoute(base, routes[path] as (typeof routes)['everything'], {
    method: 'GET',
    path: `/v1/${path}`,
    name: `list-${path}`.replaceAll(/-(?<letter>[a-z])/gv, (_, letter: string) => letter.toUpperCase()),
  });
const findClaims = defineTool({
  ...contract,
  effect: 'read',
  input: ListQuery(ClaimId),
  output: List(Claim),
  handler: async ({ input }) => {
    const answer = await acme.byId(input.limit, input.startingAfter, input.endingBefore);
    return { data: answer.data.map(presentClaim), hasMore: answer.has_more };
  },
});
const app = base
  .mount(
    ...(Object.keys(routes) as (keyof typeof routes)[]).map(bind),
    bindTool(base, findClaims, 'find-claims'),
  )
  .build();
const dispatch = createTestHandler(app, {
  basePath: '/api',
  transports: [mcp({ scope: false })],
  verify: async () => ({
    sub: 'user_1',
    client_id: 'web',
    org_id: 'org_clinic',
    scope: 'billing:claims:read',
  }),
});

interface Answer {
  data: { id: string }[];
  hasMore: boolean;
  nextPage?: string | null;
}
const headers = {
  authorization: 'Bearer token',
  accept: 'application/json, text/event-stream',
  'content-type': 'application/json',
};
const askPage = async (path: string) => {
  const response = await dispatch(
    new Request(`https://billing.example.test/api/v1/${path}`, { headers }),
    {},
  );
  return { status: response.status, body: (await response.json()) as Answer };
};
/** Every claim, read page by page as a caller does. */
const walk = async (path: string, goesOn: (page: Answer) => string, query = ''): Promise<string[]> => {
  const { status, body } = await askPage(`${path}?limit=3${query}`);
  expect(status).toBe(200);
  const ids = body.data.map(({ id }) => id);
  return body.hasMore ? [...ids, ...(await walk(path, goesOn, goesOn(body)))] : ids;
};
const afterLast = ({ data }: Answer) => `&startingAfter=${data.at(-1)?.id}`;

afterEach(() => void vi.restoreAllMocks());

describe('the page of another API', () => {
  const first = {
    id: 'CLM-7',
    object: 'claim',
    sentAt: '2026-01-07T15:00:00Z',
    payer: { object: 'payer', name: 'Payer' },
  };

  it('is a list, all at once or by id, forward and back', async () => {
    for (const path of ['everything', 'by-id']) {
      expect((await askPage(`${path}?limit=1`)).body).toStrictEqual<unknown>({
        object: 'list',
        url: `/api/v1/${path}`,
        data: [first],
        hasMore: true,
      });
      expect(await walk(path, afterLast)).toEqual(numbers);
      const { body } = await askPage(`${path}?limit=2&endingBefore=CLM-4`);
      expect(body).toMatchObject({ data: [{ id: 'CLM-6' }, { id: 'CLM-5' }], hasMore: true });
    }
  });

  it('is a search, by a cursor of its own, which also says whether it has more', async () => {
    expect((await askPage('by-cursor?limit=1')).body).toStrictEqual<unknown>({
      object: 'search_result',
      url: '/api/v1/by-cursor',
      data: [first],
      hasMore: true,
      nextPage: '1',
    });
    expect(await walk('by-cursor', ({ nextPage }) => `&page=${nextPage}`)).toEqual(numbers);
    for (const path of ['empty-cursor', 'absent-cursor']) {
      expect((await askPage(path)).body).toMatchObject({ hasMore: false, nextPage: null });
    }
  });

  it('is the page of a tool that only agents have', async () => {
    const response = await dispatch(
      new Request('https://billing.example.test/mcp', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/call',
          params: { name: 'find_claims', arguments: { limit: 1 } },
        }),
      }),
      {},
    );
    const sentText = await response.text();
    const line = sentText.split('\n').find((sent) => sent.startsWith('data:'));
    expect(JSON.parse(line?.slice('data:'.length) ?? sentText)).toMatchObject({
      result: { structuredContent: { object: 'list', data: [first], hasMore: true } },
    });
  });
});

it('says what to answer in place of rows alone, or of a page without an end', async () => {
  const mistake = async (path: string) => {
    const said: string[] = [];
    vi.spyOn(console, 'error').mockImplementation((line: string) => void said.push(String(line)));
    expect((await askPage(path)).status).toBe(500);
    return said.join('\n');
  };
  expect(await mistake('list-of-rows')).toContain(
    'For rows of another API, answer its page, { data, hasMore }',
  );
  expect(await mistake('search-of-rows')).toContain('{ data, nextPage }');
  expect(await mistake('no-page')).toContain('Take ListQuery(NoteId), or answer { data, hasMore }');
  expect(await mistake('no-more')).toContain('/hasMore must be present');
  expect(await mistake('undeclared')).toContain('must not be present');
});
