/**
 * What the pages an agent reads say of who may call an operation, beside its scopes: in words, wherever the
 * scopes are listed, and only when its contract states `credentials` or `actorKinds`.
 */
import { describe, expect, it } from 'bun:test';

import { defineHandler, nube } from '../../src';
import { bindRoute } from '../../src/bind';
import { operationDocs } from '../../src/core/documents/operation-docs';
import { defineErrors } from '../../src/core/errors/errors';

type Fields = Record<string, unknown>;

/** The pages of a service with one route, its contract changed by `patch`. */
const createPages = (patch: Fields) => {
  const base = nube({
    name: 'notes',
    namespace: 'notes',
    title: 'Notes',
    version: '1',
    origin: 'https://notes.example.test',
    tokens: {},
    errors: defineErrors({}),
  });
  const route = defineHandler({
    description: 'Connect an account.',
    permissions: ['notes:accounts:write'],
    openapi: true,
    handler: () => ({}),
    ...patch,
  } as never);
  const bound = bindRoute(base, route as never, {
    method: 'POST',
    path: '/v1/accounts',
    name: 'connectAccount',
  });
  return operationDocs(base.mount(bound).build(), '/api') as unknown as Record<string, string>;
};

describe('who may call, in the pages an agent reads', () => {
  it.each<[Fields, string]>([
    [{ credentials: ['session'] }, "a person signed in to this service's own app"],
    [{ credentials: ['consent'] }, 'an application that a person allowed'],
    [
      { credentials: ['session', 'consent'] },
      "a person signed in to this service's own app or an application that a person allowed",
    ],
    [
      { credentials: ['machine', 'api_key'] },
      'a service with a token of its own or a caller with an API key',
    ],
    [{ actorKinds: ['user'] }, 'a person or an application that a person allowed'],
    [{ actorKinds: ['service'] }, 'a service that acts for itself'],
    [{ actorKinds: ['user'], credentials: ['api_key'] }, 'a person with an API key'],
    [{ actorKinds: ['service'], credentials: ['api_key'] }, 'a service with an API key'],
    // A machine is no person, so no page offers it.
    [
      { actorKinds: ['user'], credentials: ['machine', 'session'] },
      "a person signed in to this service's own app",
    ],
  ])('says of %j that only %s may call', (patch, who) => {
    const pages = createPages(patch);
    expect(pages['/operations/connectAccount.md']).toContain(
      `Permissions required\nnotes:accounts:write\n\nCaller required\nOnly ${who}. Any other is answered FORBIDDEN, whatever its scopes.\n\n## Input`,
    );
    expect(pages['/llms.txt']).toContain(`Connect an account. Only ${who} may call it.\n`);
    expect(pages['/permissions.md']).toContain(`| connectAccount | notes:accounts:write; only ${who} |\n`);
  });

  it.each<Fields>([{}, { actorKinds: ['user', 'service'] }])('says nothing of %j', (patch) => {
    const pages = createPages(patch);
    expect(pages['/operations/connectAccount.md']).toContain('notes:accounts:write\n\n## Input');
    expect(pages['/llms.txt']).toContain('Connect an account.\n');
    expect(pages['/permissions.md']).toContain('| connectAccount | notes:accounts:write |\n');
  });

  it('says it of an operation that asks for no scope too', () => {
    const pages = createPages({ permissions: false, credentials: ['session'] });
    expect(pages['/permissions.md']).toContain(
      "| connectAccount | Authenticated caller; only a person signed in to this service's own app |",
    );
  });
});
