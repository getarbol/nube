import { expect, it } from 'bun:test';

/** What an agent is told of a record that a guide writes: what it lacks, and where to put it. */
import { Value } from 'typebox/value';

import { defineErrors, defineHandler, FieldIssues, nube, Type } from '../../src';
import { bindRoute } from '../../src/bind';
import { guideIssues } from '../../src/fhir';
import { AmbulatoryRDA } from '../../src/fhir/guides/colombia';
import { mcp } from '../../src/mcp';
import { createTestHandler } from '../../src/testing';
import { visit } from '../core/guides/record';

const ORIGIN = 'https://visits.example.test';
const ENCOUNTERS_READ = 'visits:encounters:read';
/** A visit whose note has no PDF yet. */
const unsigned: AmbulatoryRDA = { ...visit, addendumDocuments: [] };

const visits = nube<Record<string, string>>({
  name: 'visits',
  namespace: 'visits',
  title: 'Visits',
  version: '1',
  origin: ORIGIN,
  tokens: { audience: `${ORIGIN}/mcp` },
  errors: defineErrors({}),
});
const application = visits
  .mount(
    bindRoute(
      visits,
      defineHandler({
        description: 'Say what a visit still needs for the summary that the Ministry of Health asks for.',
        permissions: [ENCOUNTERS_READ],
        output: { issues: FieldIssues },
        mcp: { name: 'check_visit_summary', idempotent: true },
        handler: () => ({ issues: guideIssues(AmbulatoryRDA, unsigned) }),
      }),
      { method: 'GET', path: '/v1/visit/summary/issues', name: 'checkVisitSummary' },
    ),
  )
  .mount(
    bindRoute(
      visits,
      defineHandler({
        description: 'Send the summary of a visit to the Ministry of Health.',
        permissions: [ENCOUNTERS_READ],
        output: { entries: Type.Integer() },
        errors: ['RECORD_INCOMPLETE'],
        mcp: { name: 'send_visit_summary', idempotent: true },
        handler: () => ({ entries: Value.Encode(AmbulatoryRDA, unsigned).entry?.length ?? 0 }),
      }),
      { method: 'POST', path: '/v1/visit/summary', name: 'sendVisitSummary' },
    ),
  )
  .build();
const dispatch = createTestHandler(application, {
  transports: [mcp({ scope: false })],
  verify: async () =>
    await Promise.resolve({
      sub: 'user_ana',
      org_id: 'org_acme',
      client_id: 'client_app',
      aud: `${ORIGIN}/mcp`,
      scope: ENCOUNTERS_READ,
    }),
});
const call = async (method: string, params: object) => {
  const response = await dispatch(
    new Request(`${ORIGIN}/mcp`, {
      method: 'POST',
      headers: {
        authorization: 'Bearer token',
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    }),
    {},
  );
  const text = await response.text();
  const json = text.startsWith('{')
    ? text
    : (text.split('\n').findLast((line) => line.startsWith('data:')) ?? '');
  return (JSON.parse(json.replace(/^data:/v, '')) as { result: Record<string, unknown> }).result;
};

it('tells an agent what a visit lacks, by the field that holds it', async () => {
  const { structuredContent } = await call('tools/call', { name: 'check_visit_summary', arguments: {} });
  expect(structuredContent).toStrictEqual({
    issues: [{ code: 'MISSING', path: '/addendumDocuments', message: 'must have at least one' }],
  });
});

it('tells it the same when it tries to send the summary', async () => {
  const failed = await call('tools/call', { name: 'send_visit_summary', arguments: {} });
  expect(failed.isError).toBe(true);
  expect(JSON.stringify(failed)).toContain('/addendumDocuments');
});

it('lists tools that are small', async () => {
  const { tools } = (await call('tools/list', {})) as { tools: { name: string }[] };
  expect(tools.map(({ name }) => name)).toStrictEqual(['check_visit_summary', 'send_visit_summary']);
  expect(JSON.stringify(tools).length).toBeLessThan(2000);
});
