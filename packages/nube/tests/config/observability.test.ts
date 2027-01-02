/**
 * What a Worker keeps of itself when its project states nothing: every log, trace and issue, with the query
 * string of each address, so that a call can be followed whole. What the project states wins.
 */
import { expect, it } from 'bun:test';

import { workerConfig } from '../../src/config/options';
import type { NubeOptions } from '../../src/config/options';

const WORKER = { crons: [], queues: [], mcp: false, plainRoutes: [] };

/** The observability of a lookups service that states this much of it. */
const observability = (stated?: NubeOptions['observability']) =>
  workerConfig(
    '/nonexistent/lookups',
    {
      name: 'lookups',
      compatibilityDate: '2026-12-21',
      origin: 'https://lookups.example.test',
      tokens: { issuer: 'https://auth.example.test' },
      ...(stated ? { observability: stated } : {}),
    },
    WORKER,
  ).observability;

it('keeps the query string of each address by default', () => {
  expect(observability()).toEqual({
    enabled: true,
    redactQueryString: false,
    logs: { enabled: true, invocationLogs: true },
    traces: { enabled: true },
    issues: { enabled: true },
  });
});

it('removes it in a service that says so', () => {
  expect(observability({ redactQueryString: true })).toMatchObject({
    enabled: true,
    redactQueryString: true,
  });
});
