/**
 * The two providers an access.ts can name, against a stand-in for each service: what they send, and that only a
 * plain decision is one.
 */
import { afterEach, beforeEach, expect, it, vi } from 'vite-plus/test';

import type { AccessContext } from '../../src';
import { authzenAccess } from '../../src/access/authzen';
import { reportableError } from '../../src/core/observability/diagnostics';
import { pageOf } from '../../src/testing/workos';
import { workosAccess } from '../../src/workos';

const service = vi.fn<typeof fetch>();
beforeEach(() => {
  vi.stubGlobal('fetch', service);
});
afterEach(() => {
  service.mockReset();
  vi.unstubAllGlobals();
});

const MEMBERSHIP = 'om_01HXYZ';
/** A new request's context, whose token names the caller's membership unless `claims` says otherwise. */
const contextOf = (claims: Record<string, unknown> = {}): AccessContext<{ KEY: string }> => ({
  env: { KEY: 'service-key' },
  principal: {
    actorId: 'user_ana',
    actorKind: 'user',
    organizationId: 'org_acme',
    requestId: '0190f1a2-7b3c-7d4e-8f5a-6b7c8d9e0f1a',
  },
  claims: { sub: 'user_ana', org_id: 'org_acme', organization_membership_id: MEMBERSHIP, ...claims },
  signal: new AbortController().signal,
});
const subject = { type: 'user', id: 'user_ana', properties: { organization_id: 'org_acme' } };
const edit = { subject, action: { name: 'edit' }, resource: { type: 'project', id: 'project_7' } };
/** The URL and the JSON body of one request the service received. */
const received = (index: number) => {
  const [url, init] = service.mock.calls[index] ?? [];
  return { url: String(url), init, body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined };
};

it('asks an AuthZEN service as the specification writes it', async () => {
  const provider = authzenAccess<{ KEY: string }>({
    url: 'https://pdp.example.test/tenant/',
    headers: ({ KEY }) => ({ authorization: `Bearer ${KEY}` }),
  });
  service.mockResolvedValueOnce(Response.json({ decision: true, context: { reason: 'owner' } }));
  service.mockResolvedValueOnce(Response.json({ decision: false }));
  expect(await provider.evaluate(edit, contextOf())).toBe(true);
  expect(await provider.evaluate(edit, contextOf())).toBe(false);
  const { url, init, body } = received(0);
  expect(url).toBe('https://pdp.example.test/tenant/access/v1/evaluation');
  expect(body).toEqual(edit);
  expect(init).toMatchObject({ method: 'POST', redirect: 'manual' });
  expect(new Headers(init?.headers).get('authorization')).toBe('Bearer service-key');
  expect(new Headers(init?.headers).get('x-request-id')).toBe(contextOf().principal.requestId);
});

it('reads every page of an AuthZEN search, and answers no part of one', async () => {
  const provider = authzenAccess<{ KEY: string }>({ url: 'https://pdp.example.test' });
  const search = { subject, action: { name: 'read' }, resource: { type: 'project' } };
  const page = (id: string, next: string) =>
    Response.json({ page: { next_token: next }, results: [{ type: 'project', id }] });
  service.mockResolvedValueOnce(page('project_1', 'more')).mockResolvedValueOnce(page('project_2', ''));
  expect(await provider.search(search, contextOf())).toEqual(['project_1', 'project_2']);
  expect(received(1)).toMatchObject({
    url: 'https://pdp.example.test/access/v1/search/resource',
    body: { ...search, page: { token: 'more' } },
  });
  service.mockImplementation(async () => page('project_1', 'more'));
  await expect(provider.search(search, contextOf())).rejects.toThrow('narrow it by its parent');
  service.mockImplementation(async () => Response.json({ results: [{ type: 'user', id: 'user_1' }] }));
  await expect(provider.search(search, contextOf())).rejects.toThrow('something other than a project');
  service.mockImplementation(async () => Response.json({ results: [], page: { next_token: 7 } }));
  await expect(provider.search(search, contextOf())).rejects.toThrow('page token that is no text');
});

it('throws for whatever is no decision, whichever the service', async () => {
  const providers = [
    authzenAccess<{ KEY: string }>({ url: 'https://pdp.example.test' }),
    workosAccess<{ KEY: string }>({ apiKey: ({ KEY }) => KEY }),
  ];
  const answers = [
    () => new Response('denied', { status: 403 }),
    () => new Response(null, { status: 500 }),
    () => new Response(null, { status: 302, headers: { location: 'https://elsewhere.example.test' } }),
    () => Response.json({ decision: 'true', authorized: 'true' }),
    () => Response.json([]),
    () => new Response('{"decision":true,"authorized":true}'),
  ];
  for (const provider of providers) {
    for (const answer of answers) {
      service.mockResolvedValueOnce(answer());
      // oxlint-disable-next-line no-await-in-loop -- each answer belongs to one question.
      await expect(provider.evaluate(edit, contextOf())).rejects.toThrow();
    }
  }
  expect(() => authzenAccess({ url: 'http://pdp.example.test' })).toThrow('HTTPS URL');
  expect(() => authzenAccess({ url: 'https://user:key@pdp.example.test' })).toThrow('HTTPS URL');
});

it('takes no address of Auth0 for an AuthZEN service, and says what asks Auth0 FGA', () => {
  for (const url of [
    'https://example.us.auth0.com',
    'https://auth0.com/fga',
    'https://api.us1.fga.dev/stores/store_1',
  ]) {
    expect(() => authzenAccess({ url })).toThrow('auth0Access, from @arbol-ai/nube/auth0');
  }
  for (const url of [
    'https://notauth0.com',
    'https://auth0.com.example.test',
    'https://fga.example.test/auth0.com',
  ]) {
    expect(authzenAccess({ url })).toBeDefined();
  }
});

it('asks once more a service that is out of reach, whichever it is, and never one that refused', async () => {
  const providers = [
    authzenAccess<{ KEY: string }>({ url: 'https://pdp.example.test' }),
    workosAccess<{ KEY: string }>({ apiKey: ({ KEY }) => KEY }),
  ];
  const broken = () => {
    const body = new ReadableStream({ pull: (stream) => stream.error(new Error('connection lost')) });
    return new Response(body, { headers: { 'content-type': 'application/json' } });
  };
  const outages = [
    ...[502, 503, 504].map((status) => async () => new Response(null, { status })),
    async () => broken(),
    async () => {
      throw new TypeError('fetch failed');
    },
  ];
  // oxlint-disable no-await-in-loop -- each question belongs to one outage.
  for (const provider of providers) {
    for (const outage of outages) {
      service.mockReset();
      service.mockImplementationOnce(outage);
      service.mockResolvedValueOnce(Response.json({ decision: true, authorized: true }));
      expect(await provider.evaluate(edit, contextOf())).toBe(true);
      expect(received(1)).toEqual(received(0));
      service.mockReset();
      service.mockImplementation(outage);
      await expect(provider.evaluate(edit, contextOf())).rejects.toThrow();
      expect(service).toHaveBeenCalledTimes(2);
    }
    for (const status of [401, 403, 429, 500]) {
      service.mockReset();
      service.mockImplementation(async () => new Response(null, { status }));
      await expect(provider.evaluate(edit, contextOf())).rejects.toThrow(`answered ${status}`);
      expect(service).toHaveBeenCalledTimes(1);
    }
  }
  // oxlint-enable no-await-in-loop
});

it('tells the log of a deployed Worker which service gave no decision, and what to look at', async () => {
  const provider = workosAccess<{ KEY: string }>({ apiKey: ({ KEY }) => KEY });
  const logged = async (answer: () => Response): Promise<string> => {
    service.mockImplementation(async () => answer());
    const asked = async () => await provider.evaluate(edit, contextOf());
    const failed = await asked().catch((error: unknown) => error);
    return String(reportableError(failed, 'nube.access.check_failed'));
  };
  expect(await logged(() => new Response(null, { status: 401 }))).toBe(
    'ProjectError: api.workos.com answered 401. Check the credential this Worker sends it.'
  );
  expect(await logged(() => new Response(null, { status: 422 }))).toBe(
    'ProjectError: api.workos.com answered 422.'
  );
  expect(await logged(() => new Response(null, { status: 503 }))).toBe(
    'OutOfReachError: api.workos.com answered 503.'
  );
  expect(await logged(() => Response.json({ authorized: 'yes' }))).toBe(
    'ProjectError: The service answered no decision.'
  );
});

it('asks no more once the time to answer is over', async () => {
  const provider = workosAccess<{ KEY: string }>({ apiKey: ({ KEY }) => KEY });
  const deadline = new AbortController();
  service.mockImplementation(async () => {
    deadline.abort(new DOMException('The time is over.', 'TimeoutError'));
    throw deadline.signal.reason;
  });
  await expect(provider.evaluate(edit, { ...contextOf(), signal: deadline.signal })).rejects.toThrow(
    'The time is over.'
  );
  expect(service).toHaveBeenCalledTimes(1);
});

it('asks WorkOS about the membership the token names, by the project’s own id', async () => {
  const provider = workosAccess<{ KEY: string }>({ apiKey: ({ KEY }) => KEY });
  service.mockResolvedValueOnce(Response.json({ authorized: true }));
  expect(await provider.evaluate(edit, contextOf())).toBe(true);
  expect(service).toHaveBeenCalledTimes(1);
  expect(received(0)).toMatchObject({
    url: `https://api.workos.com/authorization/organization_memberships/${MEMBERSHIP}/check`,
    init: { method: 'POST', redirect: 'manual' },
    body: {
      permission_slug: 'project:edit',
      resource_type_slug: 'project',
      resource_external_id: 'project_7',
    },
  });
  // A resource WorkOS does not know is denied, so the answer never says which ids exist.
  service.mockResolvedValueOnce(new Response(null, { status: 404 }));
  expect(await provider.evaluate(edit, contextOf())).toBe(false);
});

it('looks up the active membership once per request when the token names none of this caller', async () => {
  const provider = workosAccess<{ KEY: string }>({ apiKey: ({ KEY }) => KEY });
  for (const claims of [
    { organization_membership_id: undefined },
    { sub: 'user_ben' },
    { org_id: 'org_other' },
    { organization_membership_id: 'om_x/../../check' },
  ]) {
    const context = contextOf(claims);
    service.mockReset();
    service.mockResolvedValueOnce(
      Response.json({
        data: [
          { id: 'om_OLD', status: 'inactive', user_id: 'user_ana', organization_id: 'org_acme' },
          { id: 'om_BEN', status: 'active', user_id: 'user_ben', organization_id: 'org_acme' },
          { id: 'om_NOW', status: 'active', user_id: 'user_ana', organization_id: 'org_acme' },
        ],
      })
    );
    service.mockImplementation(async () => Response.json({ authorized: true }));
    // oxlint-disable no-await-in-loop -- one request asks twice, the second time knowing its membership.
    expect(await provider.evaluate(edit, context)).toBe(true);
    expect(await provider.evaluate({ ...edit, action: { name: 'read' } }, context)).toBe(true);
    // oxlint-enable no-await-in-loop
    expect(service).toHaveBeenCalledTimes(3);
    expect(received(0).url).toBe(
      'https://api.workos.com/user_management/organization_memberships?user_id=user_ana&organization_id=org_acme&statuses=active'
    );
    expect(received(1).url).toContain('/organization_memberships/om_NOW/check');
  }
});

it('denies a caller WorkOS has no membership for, and a service, without a check', async () => {
  const provider = workosAccess<{ KEY: string }>({ apiKey: ({ KEY }) => KEY });
  service.mockResolvedValueOnce(Response.json({ data: [] }));
  expect(await provider.evaluate(edit, contextOf({ organization_membership_id: undefined }))).toBe(false);
  expect(service).toHaveBeenCalledTimes(1);
  const person = contextOf();
  const machine = { ...person, principal: { ...person.principal, actorKind: 'service' as const } };
  expect(await provider.evaluate(edit, machine)).toBe(false);
  expect(service).toHaveBeenCalledTimes(1);
});

it('lists every resource of a parent in WorkOS, page by page and of the type asked', async () => {
  const provider = workosAccess<{ KEY: string }>({ apiKey: ({ KEY }) => KEY });
  const within = { type: 'workspace', id: 'workspace_1' };
  const search = { subject, action: { name: 'read' }, resource: { type: 'project', parent: within } };
  const child = (id: string, type = 'project') => ({
    id: `resource_${id}`,
    external_id: id,
    resource_type_slug: type,
  });
  const projects = Array.from({ length: 230 }, (_, index) => `project_${index}`);
  const children = [child('folder_1', 'folder'), ...projects.map((id) => child(id))];
  service.mockImplementation(async (input) =>
    Response.json(pageOf(children, new URL(String(input)).searchParams))
  );
  expect(await provider.search(search, contextOf())).toEqual(projects);
  expect(service).toHaveBeenCalledTimes(3);
  const { searchParams } = new URL(received(1).url);
  expect(Object.fromEntries(searchParams)).toEqual({
    permission_slug: 'project:read',
    parent_resource_type_slug: 'workspace',
    parent_resource_external_id: 'workspace_1',
    order: 'desc',
    limit: '100',
    after: 'resource_project_98',
  });
  await expect(provider.search({ ...search, resource: { type: 'project' } }, contextOf())).rejects.toThrow(
    'name it, such as its workspace'
  );
  // A list that breaks off, or holds a resource nobody could filter by, is no list.
  service.mockResolvedValueOnce(
    Response.json({ data: [child('project_1')], list_metadata: { after: 'r_1' } })
  );
  service.mockResolvedValueOnce(new Response(null, { status: 404 }));
  await expect(provider.search(search, contextOf())).rejects.toThrow('lost the list');
  service.mockResolvedValueOnce(
    Response.json({ data: [{ resource_type_slug: 'project', external_id: null }] })
  );
  await expect(provider.search(search, contextOf())).rejects.toThrow('without an external id');
});
