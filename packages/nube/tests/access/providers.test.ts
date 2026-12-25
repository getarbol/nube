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
/** The two providers, asked with the service's key. */
const authzen = () => authzenAccess((_env: { KEY: string }) => ({ url: 'https://pdp.example.test' }));
const workos = () => workosAccess(({ KEY }: { KEY: string }) => ({ apiKey: KEY }));
const subject = { type: 'user', id: 'user_ana', properties: { organization_id: 'org_acme' } };
const edit = { subject, action: { name: 'edit' }, resource: { type: 'project', id: 'project_7' } };
/** The URL and the JSON body of one request the service received. */
const received = (index: number) => {
  const [url, init] = service.mock.calls[index] ?? [];
  return { url: String(url), init, body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined };
};

it('asks an AuthZEN service as the specification writes it', async () => {
  const provider = authzenAccess(async ({ KEY }: { KEY: string }) => ({
    url: 'https://pdp.example.test/tenant/',
    headers: { authorization: `Bearer ${KEY}` },
  }));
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
  const provider = authzen();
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
  const providers = [authzen(), workos()];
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
});

it('says which setting of an AuthZEN service is wrong, before it is asked', async () => {
  const url = 'https://pdp.example.test';
  // The compiler refuses the last two, which a cast lets through.
  const mistakes: [settings: object, why: string][] = [
    [{ url: 'http://pdp.example.test' }, 'reached at an HTTPS URL'],
    [{ url: 'https://user:key@pdp.example.test' }, 'HTTPS URL without credentials'],
    [{ url, header: {} }, 'authzenAccess does not take header. It takes url, headers, endpoints.'],
    [{ url, endpoints: { search: '/search' } }, 'authzenAccess: endpoints does not take search.'],
  ];
  for (const [settings, why] of mistakes) {
    const provider = authzenAccess((_env: { KEY: string }) => settings as never);
    // oxlint-disable-next-line no-await-in-loop -- each mistake belongs to one provider.
    await expect(provider.evaluate(edit, contextOf())).rejects.toMatchObject({
      name: 'ProjectError',
      message: expect.stringContaining(why),
    });
  }
  expect(service).not.toHaveBeenCalled();
});

it('asks a service on this machine over HTTP, and no other', async () => {
  service.mockImplementation(async () => Response.json({ decision: true }));
  for (const url of ['http://localhost:8080', 'http://127.0.0.1:8080']) {
    const provider = authzenAccess((_env: { KEY: string }) => ({ url }));
    // oxlint-disable-next-line no-await-in-loop -- each address belongs to one provider.
    expect(await provider.evaluate(edit, contextOf())).toBe(true);
  }
  expect(service).toHaveBeenCalledTimes(2);
  const elsewhere = authzenAccess((_env: { KEY: string }) => ({ url: 'http://localhost.example.test' }));
  await expect(elsewhere.evaluate(edit, contextOf())).rejects.toThrow('HTTP one on this machine');
});

it('takes no address of Auth0 for an AuthZEN service, and says what asks Auth0 FGA', async () => {
  const ask = async (url: string) =>
    await authzenAccess((_env: { KEY: string }) => ({ url })).evaluate(edit, contextOf());
  const auth0 = [
    'https://example.us.auth0.com',
    'https://auth0.com/fga',
    'https://api.us1.fga.dev/stores/store_1',
  ];
  for (const url of auth0) {
    // oxlint-disable-next-line no-await-in-loop -- each address belongs to one provider.
    await expect(ask(url)).rejects.toThrow('auth0Access, from @arbol-ai/nube/auth0');
  }
  expect(service).not.toHaveBeenCalled();
  service.mockImplementation(async () => Response.json({ decision: true }));
  const others = [
    'https://notauth0.com',
    'https://auth0.com.example.test',
    'https://fga.example.test/auth0.com',
  ];
  await expect(Promise.all(others.map(ask))).resolves.toEqual([true, true, true]);
});

it('asks once more a service that is out of reach, whichever it is, and never one that refused', async () => {
  const providers = [authzen(), workos()];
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
  const provider = workos();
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
  expect(await logged(() => new Response('a page, and no JSON'))).toBe(
    'ProjectError: api.workos.com answered no JSON object.'
  );
  expect(await logged(() => Response.json({ authorized: true, more: 'x'.repeat(1_048_576) }))).toBe(
    'ProjectError: api.workos.com answered more than 1048576 bytes at once.'
  );
});

it('asks no more once the time to answer is over', async () => {
  const provider = workos();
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
  const provider = workos();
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

it('names a permission and the membership’s claim as its settings say', async () => {
  const provider = workosAccess(({ KEY }: { KEY: string }) => ({
    apiKey: KEY,
    permission: (action, resource) => `${resource}s.${action}`,
    membershipClaim: 'membership',
  }));
  service.mockImplementation(async () => Response.json({ authorized: true }));
  expect(await provider.evaluate(edit, contextOf({ membership: 'om_CLAIMED' }))).toBe(true);
  expect(service).toHaveBeenCalledTimes(1);
  expect(received(0).url).toBe(
    'https://api.workos.com/authorization/organization_memberships/om_CLAIMED/check'
  );
  expect(received(0).body).toMatchObject({ permission_slug: 'projects.edit' });
});

it('says which of its settings is wrong, before WorkOS is asked', async () => {
  // The compiler refuses the first, and a cast lets it through. The second is a variable the environment does not have.
  const misspelled = workosAccess(() => ({ apiKey: 'service-key', permissions: () => 'edit' }) as never);
  await expect(misspelled.evaluate(edit, contextOf())).rejects.toMatchObject({
    name: 'ProjectError',
    message: 'workosAccess does not take permissions. It takes apiKey, permission, membershipClaim.',
  });
  const unset = workosAccess(({ KEY }: { KEY?: string }) => ({ apiKey: KEY ?? '' }));
  await expect(unset.evaluate(edit, { ...contextOf(), env: {} })).rejects.toMatchObject({
    name: 'ProjectError',
    message: 'workosAccess: apiKey answered no secret.',
  });
  expect(service).not.toHaveBeenCalled();
});

it('looks up the active membership once per request when the token names none of this caller', async () => {
  const provider = workos();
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
  const provider = workos();
  service.mockResolvedValueOnce(Response.json({ data: [] }));
  expect(await provider.evaluate(edit, contextOf({ organization_membership_id: undefined }))).toBe(false);
  expect(service).toHaveBeenCalledTimes(1);
  const person = contextOf();
  const machine = { ...person, principal: { ...person.principal, actorKind: 'service' as const } };
  expect(await provider.evaluate(edit, machine)).toBe(false);
  expect(service).toHaveBeenCalledTimes(1);
});

/** A resource as WorkOS lists it, in the workspace of these tests unless `stated` says otherwise. */
const resourceOf = (id: string, stated: Record<string, unknown> = {}) => ({
  id: `resource_${id}`,
  external_id: id,
  resource_type_slug: 'project',
  organization_id: 'org_acme',
  parent_resource_id: 'resource_workspace_1',
  ...stated,
});
const workspace = resourceOf('workspace_1', { resource_type_slug: 'workspace', parent_resource_id: null });
/** WorkOS with that workspace, which says whether the caller may do it there, what it holds and what it lists for a member. */
const workosWith = ({ mayOnAll = false, held = [workspace], listed = [workspace] }) =>
  service.mockImplementation(async (input) => {
    const { pathname, searchParams } = new URL(String(input));
    if (pathname.endsWith('/check')) {
      return Response.json({ authorized: mayOnAll });
    }
    const known = searchParams.has('resource_external_id') ? [workspace] : held;
    return Response.json(pageOf(pathname === '/authorization/resources' ? known : listed, searchParams));
  });
const inWorkspace = {
  subject,
  action: { name: 'read' },
  resource: { type: 'project', parent: { type: 'workspace', id: 'workspace_1' } },
};

it('lists all that is in a parent for whoever may do it there, which WorkOS would not list by a role further up', async () => {
  const provider = workos();
  const projects = Array.from({ length: 230 }, (_, index) => `project_${index}`);
  workosWith({ mayOnAll: true, held: projects.map((id) => resourceOf(id)), listed: [] });
  expect(await provider.search(inWorkspace, contextOf())).toEqual(projects);
  // The parent, whether the caller may do it there, and three pages.
  expect(service).toHaveBeenCalledTimes(5);
  const questions = service.mock.calls.map((_, index) => received(index));
  expect(questions.flatMap(({ body }) => body ?? [])).toEqual([
    {
      permission_slug: 'project:read',
      resource_type_slug: 'workspace',
      resource_external_id: 'workspace_1',
    },
  ]);
  expect(Object.fromEntries(new URL(questions[3]?.url ?? '').searchParams)).toEqual({
    organization_id: 'org_acme',
    resource_type_slug: 'project',
    parent_resource_id: 'resource_workspace_1',
    order: 'desc',
    limit: '100',
    after: 'resource_project_99',
  });
});

it('asks WorkOS about the organization itself by its own resource, which may have an external id of its own', async () => {
  const provider = workos();
  const own = resourceOf('acme-4711', { resource_type_slug: 'organization', parent_resource_id: null });
  const workspaceOf = (id: string, stated: object) =>
    resourceOf(id, { resource_type_slug: 'workspace', parent_resource_id: own.id, ...stated });
  const held = [
    // One names no parent and another the organization. Neither what is in a workspace nor another's is one of them.
    workspace,
    workspaceOf('workspace_2', {}),
    workspaceOf('workspace_inside', { parent_resource_id: workspace.id }),
    workspaceOf('workspace_elsewhere', { parent_resource_id: null, organization_id: 'org_other' }),
  ];
  let mayOnAll = true;
  service.mockImplementation(async (input) => {
    const { pathname, searchParams } = new URL(String(input));
    if (pathname.endsWith('/check')) {
      return Response.json({ authorized: mayOnAll });
    }
    const isOwn = searchParams.get('resource_type_slug') === 'organization';
    return Response.json(pageOf(isOwn ? [own] : held, searchParams));
  });
  const context = contextOf();
  const itself = { type: 'organization', id: 'org_acme' };
  const invite = { ...edit, action: { name: 'invite' }, resource: itself };
  expect(await provider.evaluate(invite, context)).toBe(true);
  expect(Object.fromEntries(new URL(received(0).url).searchParams)).toMatchObject({
    organization_id: 'org_acme',
    resource_type_slug: 'organization',
  });
  expect(received(1).body).toEqual({ permission_slug: 'organization:invite', resource_id: own.id });
  // What is directly in it is told apart here, since it may name no parent. The resource is asked for once in a request.
  const search = { ...inWorkspace, resource: { type: 'workspace', parent: itself } };
  expect(await provider.search(search, context)).toEqual(['workspace_1', 'workspace_2']);
  expect(service).toHaveBeenCalledTimes(4);
  expect(received(2).body).toEqual({ permission_slug: 'workspace:read', resource_id: own.id });
  expect(new URL(received(3).url).searchParams.has('parent_resource_id')).toBe(false);
  // For whoever may do it on some of them, WorkOS wants the parent named.
  mayOnAll = false;
  expect(await provider.search(search, context)).toEqual(['workspace_1', 'workspace_2']);
  expect(new URL(received(5).url).pathname).toContain(`/organization_memberships/${MEMBERSHIP}/resources`);
  expect(new URL(received(5).url).searchParams.get('parent_resource_id')).toBe(own.id);
  // Another organization's id is never answered with the caller's own.
  await provider.evaluate({ ...invite, resource: { ...itself, id: 'org_other' } }, context);
  expect(received(6).body).toMatchObject({ resource_external_id: 'org_other' });
  // Without that resource there is no answer, which is not a denial.
  for (const answered of [[], [{ ...own, organization_id: 'org_other' }], [workspace]]) {
    service.mockImplementation(async () => Response.json({ data: answered }));
    // oxlint-disable-next-line no-await-in-loop -- each answer replaces the one before.
    await expect(provider.evaluate(invite, contextOf())).rejects.toThrow('no resource of the organization');
  }
});

it('lists for anyone else what WorkOS says was shared with them', async () => {
  const provider = workos();
  const projects = [resourceOf('project_2'), resourceOf('project_5')];
  workosWith({ held: [resourceOf('project_1'), ...projects], listed: projects });
  expect(await provider.search(inWorkspace, contextOf())).toEqual(['project_2', 'project_5']);
  expect(service).toHaveBeenCalledTimes(3);
  const { pathname, searchParams } = new URL(received(2).url);
  expect(pathname).toBe(`/authorization/organization_memberships/${MEMBERSHIP}/resources`);
  expect(Object.fromEntries(searchParams)).toMatchObject({
    permission_slug: 'project:read',
    parent_resource_id: 'resource_workspace_1',
  });
});

it('answers nothing but the resources asked about, whatever WorkOS lists with them', async () => {
  const provider = workos();
  const answered = [
    resourceOf('project_1'),
    resourceOf('folder_1', { resource_type_slug: 'folder' }),
    resourceOf('project_elsewhere', { parent_resource_id: 'resource_workspace_2' }),
  ];
  workosWith({ mayOnAll: true, held: answered });
  expect(await provider.search(inWorkspace, contextOf())).toEqual(['project_1']);
  workosWith({ listed: answered });
  expect(await provider.search(inWorkspace, contextOf())).toEqual(['project_1']);
  // The workspace of these tests under another name, of another type or of another organization is not the parent.
  for (const stated of [{ external_id: 'x' }, { resource_type_slug: 'x' }, { organization_id: 'x' }]) {
    service.mockImplementation(async () =>
      Response.json({ authorized: true, data: [{ ...workspace, ...stated }] })
    );
    // oxlint-disable-next-line no-await-in-loop -- each answer replaces the one before.
    expect(await provider.search(inWorkspace, contextOf())).toEqual([]);
  }
});

it('answers no part of a list', async () => {
  const provider = workos();
  const { type } = inWorkspace.resource;
  await expect(provider.search({ ...inWorkspace, resource: { type } }, contextOf())).rejects.toThrow(
    'name it, such as its workspace'
  );
  const lists = (answers: Response[]) => {
    workosWith({});
    const whole = service.getMockImplementation();
    service.mockImplementation(async (input, init) =>
      String(input).includes('/organization_memberships/') && !String(input).endsWith('/check')
        ? (answers.shift() ?? Response.error())
        : ((await whole?.(input, init)) ?? Response.error())
    );
    return provider.search(inWorkspace, contextOf());
  };
  const first = Response.json({ data: [resourceOf('project_1')], list_metadata: { after: 'r_1' } });
  await expect(lists([first, new Response(null, { status: 404 })])).rejects.toThrow('lost the list');
  await expect(
    lists([Response.json({ data: [resourceOf('project_1', { external_id: null })] })])
  ).rejects.toThrow('without an external id');
  // One that is gone since the parent was found has nothing left to list.
  expect(await lists([new Response(null, { status: 404 })])).toEqual([]);
});
