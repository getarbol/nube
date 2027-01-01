/**
 * `nube crons`: which crons Cloudflare keeps for the deployed Worker and its build does not declare, or the
 * other way around, and with `--push`, what leaves them as the build says. `cf deploy` alone never takes the
 * last one away: it reads a build that declares no cron as one that says nothing of them, so Cloudflare goes
 * on calling a `scheduled()` that is no longer there.
 */
import { readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

import { askService, readRecords } from '../access/service';
import { isRecord } from '../core/internal/checks';

/** Where Cloudflare answers. */
const API = 'https://api.cloudflare.com/client/v4';
/** Where a build leaves what `cf deploy --prebuilt` uploads. */
const OUTPUT = '.cloudflare/output/v1';
/** The time all of it may take. */
const TIMEOUT_MS = 60_000;
/**
 * What Cloudflare calls a Worker for
 * (https://developers.cloudflare.com/cf/projects/cloudflare-config/#declare-triggers). A build that states
 * another kind may state a schedule in it, so its crons are not known.
 */
const TRIGGERS: ReadonlySet<unknown> = new Set(['fetch', 'queue', 'scheduled', 'email', 'connect']);

/** The Worker of a build, and every cron it declares. */
export interface BuiltCrons {
  worker: string;
  crons: string[];
  /** The account the build names, when it names one. */
  account?: string;
}

/**
 * Asks Cloudflare for the crons of one Worker, or leaves it with those given. Both answer the crons it then
 * has.
 */
export type AskCrons = (crons?: readonly string[]) => Promise<string[]>;

/** What would leave the deployed Worker with the crons of its build. */
export interface CronChanges {
  adds: string[];
  removes: string[];
}

/** A JSON object of the build. Whatever else is there says nothing of the crons. */
const readBuilt = (root: string, name: string): Readonly<Record<string, unknown>> => {
  const file = join(root, OUTPUT, name);
  const shown = relative(process.cwd(), file);
  try {
    const built: unknown = JSON.parse(readFileSync(file, 'utf-8'));
    if (isRecord(built)) {
      return built;
    }
  } catch (error) {
    throw new TypeError(`${shown}: cannot be read, so no cron was changed. Build the project first.`, {
      cause: error,
    });
  }
  throw new TypeError(`${shown}: holds no JSON object, so no cron was changed.`);
};

/** The cron of a trigger, and none for one of another kind. */
const readCron = (trigger: unknown): string[] => {
  if (!isRecord(trigger) || !TRIGGERS.has(trigger.type)) {
    throw new TypeError('The build states a trigger that Nube does not know, so no cron was changed.');
  }
  if (trigger.type !== 'scheduled') {
    return [];
  }
  if (typeof trigger.schedule !== 'string' || !trigger.schedule.trim()) {
    throw new TypeError('The build states a cron without its schedule, so no cron was changed.');
  }
  return [trigger.schedule];
};

/**
 * Reads the crons a build declares. It refuses a Preview, which has the name of production's Worker and none
 * of its crons, and a build that does not list its triggers: not to say is not to have none.
 */
export const readBuiltCrons = (directory: string): BuiltCrons => {
  const root = resolve(directory);
  const { buildContext, settings } = readBuilt(root, 'config.json');
  if (!isRecord(buildContext) || buildContext.isPreview !== false) {
    throw new TypeError(
      'The build is of a Preview, or does not say that it is not: only the crons of a deployed Worker change.',
    );
  }
  const { name, triggers } = readBuilt(root, 'workers/default/worker.config.json');
  if (typeof name !== 'string' || !name) {
    throw new TypeError('The build does not name its Worker, so no cron was changed.');
  }
  if (!Array.isArray(triggers)) {
    throw new TypeError('The build does not list its triggers, so no cron was changed.');
  }
  const account = isRecord(settings) ? settings.accountId : undefined;
  return {
    worker: name,
    crons: [...new Set(triggers.flatMap(readCron))],
    ...(typeof account === 'string' ? { account } : {}),
  };
};

/** The crons in an answer of Cloudflare, refused when it lists none it can read: unknown is not none. */
const cronsIn = (answer: Readonly<Record<string, unknown>> | null): string[] => {
  const listed = answer?.result;
  return readRecords(isRecord(listed) ? listed.schedules : undefined).map(({ cron }) => {
    if (typeof cron !== 'string') {
      throw new TypeError('Cloudflare answered a cron without its schedule.');
    }
    return cron;
  });
};

/** Asks as the credentials `cf deploy` reads from the environment, for the Worker of a build and no other. */
export const cronsClient = (
  { worker, account: stated }: BuiltCrons,
  { CLOUDFLARE_API_TOKEN: token, CLOUDFLARE_ACCOUNT_ID: named }: NodeJS.ProcessEnv,
): AskCrons => {
  const account = named ?? stated;
  if (!token || !account) {
    throw new TypeError('Set CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID, as for cf deploy.');
  }
  if (stated !== undefined && stated !== account) {
    throw new TypeError('CLOUDFLARE_ACCOUNT_ID is not the account of the build.');
  }
  const url = `${API}/accounts/${encodeURIComponent(account)}/workers/scripts/${encodeURIComponent(worker)}/schedules`;
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  return async (crons) => {
    let isRefused = false;
    const request: RequestInit = crons
      ? { method: 'PUT', body: JSON.stringify(crons.map((cron) => ({ cron }))) }
      : { method: 'GET' };
    try {
      const answer = await askService(
        url,
        {
          ...request,
          headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
          signal,
        },
        {
          // Cloudflare replaces the whole list, so a second PUT ends as the first.
          repeat: true,
          onCredentialRefused: () => {
            isRefused = true;
          },
        },
      );
      return cronsIn(answer);
    } catch (error) {
      if (isRefused) {
        throw new TypeError(
          `Cloudflare does not let CLOUDFLARE_API_TOKEN ${crons ? 'change' : 'read'} the crons of ${worker}. It needs Workers Scripts: Edit, in this account.`,
          { cause: error },
        );
      }
      throw error;
    }
  };
};

/** Compares the crons of the build with those Cloudflare has. It only reads. */
export const compareCrons = async (ask: AskCrons, { crons }: BuiltCrons): Promise<CronChanges> => {
  const registered = await ask();
  return {
    adds: crons.filter((cron) => !registered.includes(cron)),
    removes: registered.filter((cron) => !crons.includes(cron)),
  };
};

/** Leaves the Worker with the crons of its build, and refuses an answer that says it has others. */
export const pushCrons = async (ask: AskCrons, { worker, crons }: BuiltCrons): Promise<void> => {
  const registered = await ask(crons);
  if (registered.length !== crons.length) {
    throw new TypeError(`Cloudflare left ${worker} with ${registered.length} crons, not ${crons.length}.`);
  }
};

/** The changes as a person reads them, one a line. */
export const cronChangesText = ({ adds, removes }: CronChanges): string =>
  [...adds.map((cron) => `+ cron ${cron}`), ...removes.map((cron) => `- cron ${cron}`)].join('\n');
