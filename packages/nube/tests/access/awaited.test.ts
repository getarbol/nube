/** A call that answers without waiting for what it asked of access fails, and its log names what to correct. */
/* eslint-disable @typescript-eslint/no-floating-promises, @typescript-eslint/no-misused-promises -- the mistakes this file is about. */
import { afterEach, beforeEach, expect, it, vi } from 'bun:test';

import type { AccessCheck, PolicyConfig, PolicyProvider } from '../../src';
import { defineHandler, definePolicy, nube, standardErrors } from '../../src';
import { bindRoute } from '../../src/bind';
import { createTestHandler } from '../../src/testing';
import { known } from '../ids';

const origin = 'https://projects.example.test';
type Provider = Required<PolicyProvider<unknown>>;
const evaluate = vi.fn<Provider['evaluate']>();
const register = vi.fn<Provider['register']>();
const logged = vi.spyOn(console, 'error');
beforeEach(() => {
  evaluate.mockImplementation(() => Promise.resolve(true));
  logged.mockImplementation(() => {});
});
afterEach(() => {
  vi.resetAllMocks();
});

type Background = { waitUntil: (promise: Promise<unknown>) => void };
const background: Background = {
  waitUntil: (promise) => {
    void Promise.resolve(promise);
  },
};
/** The status of a call whose handler does this with its access. */
const readStatus = async (useAccess: (access: AccessCheck, stop: () => never) => unknown) => {
  const policy = definePolicy({
    resources: { project: { actions: ['read', 'edit'], roles: ['project-editor'] } },
    provider: { evaluate, register },
  }) as PolicyConfig;
  const details = { name: 'projects', namespace: 'projects', title: 'Projects', version: '1', origin };
  const base = nube({ ...details, tokens: {}, errors: standardErrors, policy });
  const move = defineHandler({
    description: 'Move a project.',
    permissions: false,
    async handler({ access: asked, errors }) {
      // eslint-disable-next-line react-hooks/rules-of-hooks -- it uses the access of a call, and is no hook of React.
      await useAccess(asked, () => {
        throw errors.FORBIDDEN();
      });
    },
  });
  const app = base
    .mount(bindRoute(base, move, { method: 'PUT', path: '/v1/project', name: 'moveProject' }))
    .build();
  const handler = createTestHandler(app, {
    verify: async () => ({ sub: 'user_ana', org_id: 'org_acme', client_id: 'client_app' }),
  });
  const headers = { authorization: 'Bearer token' };
  return (await handler(new Request(`${origin}/v1/project`, { method: 'PUT', headers }), {})).status;
};
const move = vi.fn<() => void>();

it('fails a call that never awaited a decision, and names it in the log without the id', async () => {
  evaluate.mockImplementation(() => Promise.resolve(false));
  const status = await readStatus((access) => {
    // eslint-disable-next-line nube/await-access -- the mistake this is about.
    if (!access.check('edit', 'project', known.project(7))) {
      throw new Error('Never thrown: a promise is true.');
    }
    move();
  });
  expect(status).toBe(500);
  expect(move).toHaveBeenCalledOnce();
  const log = logged.mock.calls.flat().map((entry) => (entry instanceof Error ? entry.stack : String(entry)));
  expect(log.join('\n')).toContain(
    "access.check('edit', 'project', …) was never awaited, so its answer decided nothing. Write await before it.",
  );
  expect(log.join('\n')).toContain('awaited.test.ts');
  expect(log.join('\n')).not.toContain(known.project(7));
});

it.each<[string, (access: AccessCheck) => unknown]>([
  [
    'a decision kept and read as it is',
    async (access) => {
      const canEdit = access.check('edit', 'project', known.project(7));
      return (await access.check('read', 'project', known.project(7))) && !canEdit;
    },
  ],
  [
    'a list filtered by decisions',
    (access) => {
      [known.project(7)].filter((id) => access.check('read', 'project', id));
    },
  ],
  [
    'a write',
    (access) => {
      // eslint-disable-next-line nube/await-access -- the mistake this is about.
      access.register('project', known.project(7));
    },
  ],
])('fails a call that never awaited %s', async (_name, useAccess) => {
  expect(await readStatus(useAccess)).toBe(500);
});

it.each<[string, (access: AccessCheck) => unknown]>([
  [
    'awaited later',
    async (access) => {
      const canEdit = access.check('edit', 'project', known.project(7));
      await access.check('read', 'project', known.project(7));
      return await canEdit;
    },
  ],
  ['returned', (access) => access.check('edit', 'project', known.project(7))],
  [
    'awaited together',
    async (access) => {
      await Promise.all([
        access.register('project', known.project(7)),
        access.register('project', known.project(8)),
      ]);
    },
  ],
  // eslint-disable promise/prefer-await-to-then -- a project may follow the answer this way: that is the case.
  ['followed', (access) => access.register('project', known.project(7)).catch(() => {})],
  ['followed to its end', (access) => access.register('project', known.project(7)).finally(() => {})],
  // eslint-enable promise/prefer-await-to-then
  [
    'left to end after the answer',
    (access) => background.waitUntil(access.register('project', known.project(7))),
  ],
])('takes an answer %s', async (_name, useAccess) => {
  expect(await readStatus(useAccess)).toBe(200);
  expect(logged).not.toHaveBeenCalled();
});

it('answers the failure of a handler that stopped before it needed the decision', async () => {
  const status = await readStatus((access, stop) => {
    const canEdit = access.check('edit', 'project', known.project(7));
    stop();
    return canEdit;
  });
  expect(status).toBe(403);
  expect(logged).not.toHaveBeenCalled();
});
