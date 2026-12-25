/**
 * A route that declares `events`: a caller that asks for them reads each one as the handler sends it and the answer last,
 * and any other caller reads the answer alone.
 */
import { describe, expect, it } from 'vite-plus/test';

import { defineErrors, defineHandler, nube, t } from '../../src';
import { bindRoute } from '../../src/bind';
import { createTestHandler } from '../../src/testing';

const ORIGIN = 'https://notes.example.test';

const summarize = defineHandler({
  description: 'Summarize the notes, step by step.',
  input: { first: t.String({ description: 'The first step.' }) },
  output: { summary: t.String({ description: 'The summary.' }) },
  events: { step: t.String({ description: 'What it is doing.', maxLength: 8 }) },
  handler: ({ input, events }) => {
    events?.send({ step: input.first });
    events?.send({ step: 'write' });
    return { summary: events ? 'streamed' : 'whole' };
  },
});

const call = async (first: string, accept: string) => {
  const base = nube<Record<string, string>>({
    name: 'notes',
    namespace: 'notes',
    title: 'Notes',
    version: '1',
    origin: ORIGIN,
    tokens: { audience: `${ORIGIN}/mcp` },
    errors: defineErrors({}),
  });
  const route = bindRoute(base, summarize, {
    method: 'POST',
    path: '/v1/notes/summary',
    name: 'summarizeNotes',
  });
  const handler = createTestHandler(base.mount(route).build(), {
    verify: async () => ({ sub: 'user_1', client_id: 'web', org_id: 'org_1', scope: 'notes:notes:write' }),
  });
  const response = await handler(
    new Request(`${ORIGIN}/v1/notes/summary`, {
      method: 'POST',
      headers: { authorization: 'Bearer writer', 'content-type': 'application/json', accept },
      body: JSON.stringify({ first }),
    }),
    {}
  );
  return { status: response.status, type: response.headers.get('content-type'), text: await response.text() };
};

describe('a route that sends events', () => {
  it('sends them to a caller that asks, and its answer as the last one', async () => {
    expect(await call('read', 'text/event-stream')).toEqual({
      status: 200,
      type: 'text/event-stream',
      text: 'data: {"step":"read"}\n\ndata: {"step":"write"}\n\nevent: result\ndata: {"summary":"streamed"}\n\n',
    });
  });

  it('answers any other caller at once, with no events for its handler to send', async () => {
    const { status, text } = await call('read', 'application/json');
    expect([status, JSON.parse(text)]).toEqual([200, { summary: 'whole' }]);
  });

  it('fails on an event its schema refuses, with the status of a call that sent none', async () => {
    const { status, text } = await call('a step too long', 'text/event-stream');
    expect([status, JSON.parse(text)]).toMatchObject([500, { code: 'INTERNAL_ERROR' }]);
  });
});
