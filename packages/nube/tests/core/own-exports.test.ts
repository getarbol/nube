/**
 * The bindings a Worker Preview reads from its own `exports`: every handler receives them in `env`, the same
 * object for the same `env`, and the platform's bindings stay as they are.
 */
import { describe, expect, it, vi } from 'vite-plus/test';

import { nube, standardErrors } from '../../src';
import { createWorker } from '../../src/workers/runtime';
import type { WorkerOptions } from '../../src/workers/runtime';

vi.mock('cloudflare:workers', () => import('../../src/config/cloudflare-workers'));

interface Env {
  NAME: string;
  SCHEDULES?: unknown;
  DIRECTORY?: unknown;
}

const app = nube<Env>({
  name: 'lookups',
  namespace: 'lookups',
  title: 'Lookups',
  version: '1',
  origin: 'https://lookups.example.test',
  tokens: { audience: 'https://lookups.example.test/mcp' },
  errors: standardErrors,
}).build();

/** Delivers one scheduled event for each `env`, and answers the `env` its handler received. */
const received = async (options: WorkerOptions<Env>, envs: Env[]) => {
  const seen: Env[] = [];
  const worker = createWorker(app, {
    ...options,
    handlers: {
      scheduled: (_, env) => {
        seen.push(env);
      },
    },
  });
  for (const env of envs) {
    // oxlint-disable-next-line no-await-in-loop -- Events arrive one after the other.
    await worker.handler.scheduled?.({} as ScheduledController, env, {} as ExecutionContext);
  }
  return seen;
};

describe('own exports', () => {
  const DaySchedule = { getByName: () => 'own' };
  const exports = { DaySchedule, Directory: ({ props }: { props: object }) => ({ props }) };

  it('completes env with the Worker’s own classes and entrypoints', async () => {
    const env = { NAME: 'preview' };
    const bindings = {
      SCHEDULES: { exportName: 'DaySchedule' },
      DIRECTORY: { exportName: 'Directory', props: { source: 'api' } },
    };
    const [first, second] = await received({ own: { exports, bindings } }, [env, env]);
    expect(first).toStrictEqual({
      NAME: 'preview',
      SCHEDULES: DaySchedule,
      DIRECTORY: { props: { source: 'api' } },
    });
    expect(second).toBe(first);
    expect(env).toStrictEqual({ NAME: 'preview' });
  });

  it('names an export the Worker does not have', async () => {
    const own = { exports, bindings: { ROOMS: { exportName: 'Rooms' } } };
    await expect(received({ own }, [{ NAME: 'preview' }])).rejects.toThrow(
      'ROOMS: the Worker exports no Rooms.'
    );
  });

  it('says why a binding this environment has not is missing, once it is used', async () => {
    const own = { exports, bindings: { SCHEDULES: { missing: 'No Workflows here.' } } };
    const [seen] = await received({ own }, [{ NAME: 'preview' }]);
    const create = () => Reflect.get(seen?.SCHEDULES as object, 'create') as unknown;
    expect(create).toThrow('No Workflows here.');
  });

  it('completes the env of a class the platform constructs', () => {
    const own = { exports, bindings: { SCHEDULES: { exportName: 'DaySchedule' } } };
    class Room {
      readonly env: Env;
      constructor(_state: unknown, env: Env) {
        this.env = env;
      }
    }
    const Exported = createWorker(app, { own }).complete(Room);
    const room = new Exported({} as never, { NAME: 'production' });
    expect(room).toBeInstanceOf(Room);
    expect(room.env).toStrictEqual({ NAME: 'production', SCHEDULES: DaySchedule });
  });

  it('hands env over untouched without them', async () => {
    const env = { NAME: 'production' };
    const [seen] = await received({}, [env]);
    expect(seen).toBe(env);
  });
});
