/**
 * `nube roles --workos` against a stand-in for WorkOS's authorization API, which answers as its reference
 * says: what an environment lacks of `auth.ts`, what creates it, and what is never touched.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';

import {
  changesText,
  compareWorkos,
  connectEnvironment,
  isCurrent,
  pushWorkos,
} from '../../src/tooling/workos-roles';

const READ_NOTES = 'notebook:notes:read';
const WRITE_NOTES = 'notebook:notes:write';
const READ_LAB_RESULTS = 'laboratory:results:read';
const declared = {
  namespace: 'notebook',
  scopes: [READ_NOTES, WRITE_NOTES],
  roles: { viewer: [READ_NOTES], editor: [READ_NOTES, WRITE_NOTES] },
};

let permissions: { slug: string; name: string }[];
let roles: { slug: string; name: string; permissions: string[] }[];
let written: string[];

/**
 * Answers one request as an environment does: a role takes only permissions that exist, and lists come in
 * pages.
 */
const answer = async (request: Request): Promise<Response> => {
  const { pathname, searchParams } = new URL(request.url);
  expect(request.headers.get('authorization')).toBe('Bearer sk_test_synthetic');
  if (request.method === 'GET') {
    const from = Number(searchParams.get('after') ?? 0);
    return pathname.endsWith('/roles')
      ? Response.json({ object: 'list', data: roles })
      : Response.json({
          object: 'list',
          data: permissions.slice(from, from + 1),
          list_metadata: { before: null, after: from + 1 < permissions.length ? String(from + 1) : null },
        });
  }
  const body = (await request.json()) as { slug: string; name: string; permissions: string[] };
  written.push(`${request.method} ${pathname} ${JSON.stringify(body)}`);
  if (request.method === 'PUT') {
    const role = roles.find(({ slug }) => pathname === `/authorization/roles/${slug}/permissions`);
    if (!role || body.permissions.some((held: string) => !permissions.some(({ slug }) => slug === held))) {
      return Response.json({ message: 'Not found' }, { status: 404 });
    }
    role.permissions = body.permissions;
    return Response.json(role);
  }
  if (pathname === '/authorization/roles') {
    roles.push({ ...body, permissions: [] });
  } else {
    permissions.push(body);
  }
  return Response.json(body, { status: 201 });
};

beforeEach(() => {
  permissions = [{ slug: READ_LAB_RESULTS, name: 'Read lab results' }];
  roles = [{ slug: 'member', name: 'Member', permissions: [] }];
  written = [];
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => await answer(new Request(url, init)));
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const ask = () => connectEnvironment('sk_test_synthetic');

describe('nube roles --workos', () => {
  it('says what an environment lacks, and writes nothing', async () => {
    const changes = await compareWorkos(ask(), declared);
    expect(changesText(changes)).toBe(
      [
        `+ permission ${READ_NOTES}`,
        `+ permission ${WRITE_NOTES}`,
        '+ role viewer',
        `    + ${READ_NOTES}`,
        '+ role editor',
        `    + ${READ_NOTES}`,
        `    + ${WRITE_NOTES}`,
      ].join('\n'),
    );
    expect(isCurrent(changes)).toBe(false);
    expect(written).toEqual([]);
  });

  it('creates it, and then finds nothing to do', async () => {
    await pushWorkos(ask(), await compareWorkos(ask(), declared));
    expect(written).toEqual([
      `POST /authorization/permissions {"slug":"${READ_NOTES}","name":"Notes: read"}`,
      `POST /authorization/permissions {"slug":"${WRITE_NOTES}","name":"Notes: write"}`,
      'POST /authorization/roles {"slug":"viewer","name":"Viewer"}',
      `PUT /authorization/roles/viewer/permissions {"permissions":["${READ_NOTES}"]}`,
      'POST /authorization/roles {"slug":"editor","name":"Editor"}',
      `PUT /authorization/roles/editor/permissions {"permissions":["${READ_NOTES}","${WRITE_NOTES}"]}`,
    ]);
    expect(isCurrent(await compareWorkos(ask(), declared))).toBe(true);
    expect(roles.find(({ slug }) => slug === 'member')?.permissions).toEqual([]);
  });

  it('takes from a role a scope of this service alone, and deletes nothing', async () => {
    const old = 'notebook:notes:archive';
    permissions.push(
      { slug: READ_NOTES, name: '' },
      { slug: WRITE_NOTES, name: '' },
      { slug: old, name: '' },
    );
    roles.push(
      { slug: 'viewer', name: '', permissions: [READ_LAB_RESULTS, READ_NOTES, WRITE_NOTES] },
      { slug: 'editor', name: '', permissions: [WRITE_NOTES, READ_NOTES] },
    );
    const changes = await compareWorkos(ask(), declared);
    expect(changesText(changes)).toBe(
      [
        '~ role viewer',
        `    - ${WRITE_NOTES}`,
        `  ${old} is there and not in auth.ts: delete it in the Dashboard if nobody holds it.`,
      ].join('\n'),
    );
    await pushWorkos(ask(), changes);
    expect(written).toEqual([
      `PUT /authorization/roles/viewer/permissions {"permissions":["${READ_LAB_RESULTS}","${READ_NOTES}"]}`,
    ]);
  });

  it('creates the permissions of a project without roles', async () => {
    const changes = await compareWorkos(ask(), { ...declared, roles: {} });
    expect(changes).toEqual({ permissions: [READ_NOTES, WRITE_NOTES], roles: [], unknown: [] });
  });

  it('creates a wildcard that a role holds, and no scope of another service', async () => {
    const admin = { ...declared, roles: { admin: ['notebook:*', READ_LAB_RESULTS] } };
    const { permissions: created } = await compareWorkos(ask(), admin);
    expect(created).toEqual([READ_NOTES, WRITE_NOTES, 'notebook:*']);
    permissions = [];
    await expect(compareWorkos(ask(), admin)).rejects.toThrow(`WorkOS has no permission ${READ_LAB_RESULTS}`);
  });

  it('refuses a scope longer than WorkOS takes before it asks', async () => {
    const long = `notebook:${'a'.repeat(40)}:read`;
    await expect(compareWorkos(ask(), { ...declared, scopes: [long] })).rejects.toThrow(
      'WorkOS takes 48 characters',
    );
  });
});
