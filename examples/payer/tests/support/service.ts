/**
 * The whole service over an invented portal: a request goes in as any caller's does, and what the service
 * sends to the portal is answered here.
 */
import { spyOn } from 'bun:test';

import { mcp } from '@arbol-ai/nube/mcp';
import { createTestHandler } from '@arbol-ai/nube/testing';
import type { IntegrationCases } from '@arbol-ai/nube/testing';

import { Scope } from '#auth';
import * as network from '#lib/invented-portal';
import { app } from '#nube/app';
import { worker } from '#nube/config';

/** What the invented portal answers to a request. It throws when nothing comes back. */
export type Portal = (request: Request) => Promise<Response> | Response;

/** A token of an organization: nobody signed it, and it has the shape of one that an issuer did. */
const createToken = (organizationId: string) =>
  `${new TextEncoder().encode('{"alg":"EdDSA"}').toBase64()}.${organizationId}.unsigned`;

const LOOKUP = '/v1/affiliations/lookup';
/** The address of each operation: all of them ask the portal. */
const PATHS = Object.values(app.operations).map(({ http }) => http.path);

/** The service, asked for one invented person, with the bindings of its tests. */
export const createService = (person: IntegrationCases['person'], env: Env) => {
  const handler = createTestHandler(app, {
    ...worker.http,
    transports: [mcp({ scope: false })],
    verify: async (token) => ({
      sub: 'user_1',
      client_id: 'client_test',
      org_id: token.split('.')[1],
      scope: Object.values(Scope).join(' '),
    }),
  });
  const call = async (path: string, organizationId = 'org_1'): Promise<Response> =>
    await handler(
      new Request(`https://service.example.test/api${path}?${new URLSearchParams({ ...person })}`, {
        headers: { authorization: `Bearer ${createToken(organizationId)}` },
      }),
      env,
    );
  const replacePortal = (portal: Portal): void => {
    spyOn(network, 'askPortal').mockImplementation(async (url, init) => await portal(new Request(url, init)));
  };
  return {
    /** Asks for the affiliation, as one organization or as another. */
    openService: (portal: Portal) => {
      replacePortal(portal);
      return { ask: async () => await call(LOOKUP), askAsAnother: async () => await call(LOOKUP, 'org_2') };
    },
    /** Asks each operation, for a portal that fails: none of them may say anything of the person. */
    openEveryOperation: (portal: Portal) => {
      replacePortal(portal);
      return { ask: async () => await Promise.all(PATHS.map(async (path) => await call(path))) };
    },
  };
};
