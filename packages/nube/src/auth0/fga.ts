/**
 * Auth0 FGA over its own HTTP API, which is that of OpenFGA, the open source server it runs
 * (https://docs.fga.dev/api/service). What it holds are tuples: this user has this relation with this object.
 */
import { askService, decisionOf, everyPage, recordsOf, serviceUrl } from '../access/service';
import type { Page } from '../access/service';
import { ProjectError, isRecord, refuseMistake } from '../core/internal/checks';
import { secretText } from '../core/internal/secrets';
import type { Secret } from '../core/internal/secrets';

/** Where every region of Auth0 FGA signs its tokens. */
const TOKEN_URL = 'https://auth.fga.dev/oauth/token';
/** How long before its expiry a kept token is asked for again. */
const RENEWAL_MS = 60_000;
/** The most tuples a page of what is held has. */
const PAGE_SIZE = 100;
/** The most tuples one write takes. */
const MAX_WRITTEN = 40;
/** The most relations one request asks about. */
const MAX_CHECKED = 50;
/**
 * How many objects a list ends at without saying that there are more: Auth0 FGA, and an OpenFGA server nobody configured
 * otherwise. Each stops after three seconds too, which is later than whoever asks here waits.
 */
const OBJECT_LIMITS: readonly number[] = [10_000, 1000];
/** How many users a list ends at, of each of the two. */
const USER_LIMITS: readonly number[] = [250, 1000];

/** Where the store that decides is, and how this Worker authenticates to it. */
export interface FgaStore {
  url: string;
  storeId: string;
  clientId?: string;
  clientSecret?: Secret;
  apiToken?: Secret;
  modelId?: string;
}
/** One relation of a user, or of all who are in one, with an object, each written `<type>:<id>`. */
export interface Tuple {
  readonly user: string;
  readonly relation: string;
  readonly object: string;
}
/** What is asked of a store, and what it answers. */
type Asked = 'batch-check' | 'list-objects' | 'list-users' | 'read' | 'write' | 'authorization-models';
/** Asks a store one thing. */
export type AskFga = (asked: Asked, body?: object) => Promise<Readonly<Record<string, unknown>>>;

/** What each request says beside its own body: the model it is read by, and that no answer comes from a cache. */
const FRESH = { consistency: 'HIGHER_CONSISTENCY' };
const commonOf = (asked: Asked, modelId: string | undefined): object => ({
  ...(asked === 'write' ? {} : FRESH),
  ...(modelId && asked !== 'read' ? { authorization_model_id: modelId } : {}),
});

/** A store, asked with a token that is kept for the isolate's life. Only one that arrived is kept, never a pending request. */
export const createFgaClient = () => {
  const tokens = new Map<string, { token: string; renewAt: number }>();

  /** The token of Auth0 FGA for a client, which lives a day. */
  const clientToken = async (
    base: string,
    { clientId, clientSecret }: FgaStore,
    signal: AbortSignal
  ): Promise<string> => {
    const known = tokens.get(`${base} ${clientId}`);
    if (known && known.renewAt > Date.now()) {
      return known.token;
    }
    const body = JSON.stringify({
      grant_type: 'client_credentials',
      client_id: clientId,
      client_secret: await secretText('auth0Access: clientSecret', clientSecret),
      audience: `${base}/`,
    });
    const headers = { 'content-type': 'application/json' };
    const answer = await askService(TOKEN_URL, { method: 'POST', headers, body, signal }, { repeat: true });
    const { access_token: token, expires_in: lifetime } = answer ?? {};
    if (typeof token !== 'string' || typeof lifetime !== 'number') {
      throw new ProjectError('auth.fga.dev answered no access token.');
    }
    tokens.set(`${base} ${clientId}`, { token, renewAt: Date.now() + lifetime * 1000 - RENEWAL_MS });
    return token;
  };

  return (store: FgaStore, signal: AbortSignal): AskFga => {
    const { storeId, clientId, clientSecret, apiToken, modelId } = store;
    const isClient = Boolean(clientId && clientSecret);
    refuseMistake(
      !storeId || (isClient ? apiToken : (clientId ?? clientSecret) !== undefined),
      'auth0Access takes a storeId, and clientId and clientSecret for Auth0 FGA or apiToken for an OpenFGA server of your own.'
    );
    const base = serviceUrl(store.url);
    /** The token this Worker is known by, or undefined for a server that asks for none. */
    const tokenOf = async (): Promise<string | undefined> => {
      if (clientId) {
        return await clientToken(base, store, signal);
      }
      return apiToken === undefined ? undefined : await secretText('auth0Access: apiToken', apiToken);
    };

    return async (asked, body) => {
      const token = await tokenOf();
      const headers = {
        'content-type': 'application/json',
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      };
      // The model is the one thing read by its address: the one named, or the latest.
      const path = body ? asked : `${asked}${modelId ? `/${encodeURIComponent(modelId)}` : '?page_size=1'}`;
      const sent = body && {
        method: 'POST',
        body: JSON.stringify({ ...body, ...commonOf(asked, modelId) }),
      };
      const url = `${base}/stores/${encodeURIComponent(storeId)}/${path}`;
      try {
        // A question changes nothing, and a write ends the same when it is repeated.
        const asking = { absent: [400], repeat: true };
        const answer = await askService(url, { ...sent, headers, signal }, asking);
        if (!answer) {
          throw new ProjectError(
            `${new URL(base).host} answered 400 to ${asked}. The authorization model declares user, or service for a machine that calls, and each type of access.ts with organization, its actions and its roles as relations.`
          );
        }
        return answer;
      } catch (error) {
        // Whatever was wrong, the next request asks with a token of its own.
        tokens.delete(`${base} ${clientId}`);
        throw error;
      }
    };
  };
};

/** Whether each of these tuples holds, by what is written or by what the model makes of it: one request for every fifty. */
export const holds = async (ask: AskFga, tuples: readonly Tuple[]): Promise<boolean[]> => {
  if (!tuples.length) {
    return [];
  }
  const asked = tuples.slice(0, MAX_CHECKED);
  const checks = asked.map((tuple, index) => ({ correlation_id: String(index), tuple_key: tuple }));
  const [{ result }, others] = await Promise.all([
    ask('batch-check', { checks }),
    holds(ask, tuples.slice(MAX_CHECKED)),
  ]);
  const answers = asked.map((_, index) => {
    const answer = isRecord(result) ? result[String(index)] : undefined;
    const { allowed, error } = isRecord(answer) ? answer : {};
    // Beside a decision there may be an error that says nothing.
    if (isRecord(error) && error.message) {
      throw new ProjectError(
        'Auth0 FGA answered no decision about a relation: check that its authorization model declares it.'
      );
    }
    return decisionOf(allowed);
  });
  return [...answers, ...others];
};

/** Refuses a list that ends where the service stops, whether there are more or not: a part is never all of it. */
const refusePart = (found: readonly unknown[], limits: readonly number[], what: string): void => {
  refuseMistake(
    limits.includes(found.length),
    `Auth0 FGA lists ${found.length} ${what} at most, and may hold more: ask about an action that fewer may do.`
  );
};

/** The ids of every object of a type a user has a relation with, whatever organization it is of. */
export const objectsOf = async (
  ask: AskFga,
  { user, relation, type }: { user: string; relation: string; type: string }
): Promise<string[]> => {
  const { objects } = await ask('list-objects', { user, relation, type });
  const isNamed = (reference: unknown): reference is string =>
    typeof reference === 'string' && reference.startsWith(`${type}:`);
  if (!Array.isArray(objects) || !objects.every(isNamed)) {
    throw new ProjectError(`Auth0 FGA answered something other than a list of ${type}.`);
  }
  refusePart(objects, OBJECT_LIMITS, `of the type ${type}`);
  return objects.map((reference) => reference.slice(type.length + 1));
};

/** The ids of every person who has a relation with an object, whichever way they came to. */
export const peopleOf = async (
  ask: AskFga,
  { type, id, relation }: { type: string; id: string; relation: string }
): Promise<string[]> => {
  const { users } = await ask('list-users', {
    object: { type, id },
    relation,
    user_filters: [{ type: 'user' }],
  });
  const found = recordsOf(users);
  refusePart(found, USER_LIMITS, 'people');
  return found.map(({ object: person }) => {
    // What the model opens to everyone is answered as a wildcard, which names nobody.
    if (!isRecord(person) || typeof person.id !== 'string') {
      throw new ProjectError('Auth0 FGA answered that everyone may do this, and no list names everyone.');
    }
    return person.id;
  });
};

/** One page of the tuples written about an object, or about every object of a type (`<type>:`) that a user has a relation with. */
export const pageOfTuples = async (
  ask: AskFga,
  about: Partial<Tuple>,
  cursor?: string
): Promise<Page<Tuple>> => {
  const { tuples, continuation_token: next } = await ask('read', {
    tuple_key: about,
    page_size: PAGE_SIZE,
    ...(cursor ? { continuation_token: cursor } : {}),
  });
  const found = recordsOf(tuples).map(({ key }) => {
    const { user, relation, object } = isRecord(key) ? key : {};
    return { user: String(user), relation: String(relation), object: String(object) };
  });
  return { found, next: typeof next === 'string' && next ? next : undefined };
};
/** All of those tuples. It throws rather than answer a part of them. */
export const everyTuple = async (ask: AskFga, about: Partial<Tuple>): Promise<Tuple[]> =>
  await everyPage(async (cursor) => await pageOfTuples(ask, about, cursor));

/** Writes some tuples and takes others in one change. One that is there already, or gone already, is as it should be. */
export const writeTuples = async (
  ask: AskFga,
  { added = [], taken = [] }: { added?: readonly Tuple[]; taken?: readonly Tuple[] }
): Promise<void> => {
  await ask('write', {
    ...(added.length ? { writes: { tuple_keys: added, on_duplicate: 'ignore' } } : {}),
    ...(taken.length ? { deletes: { tuple_keys: taken, on_missing: 'ignore' } } : {}),
  });
};
/** Takes tuples in order, a write after another: whatever cuts it short leaves the last ones. */
export const takeInOrder = async (ask: AskFga, tuples: readonly Tuple[]): Promise<void> => {
  for (let start = 0; start < tuples.length; start += MAX_WRITTEN) {
    await writeTuples(ask, { taken: tuples.slice(start, start + MAX_WRITTEN) });
  }
};

/** The types the model declares with a relation of this name. */
export const typesWith = async (ask: AskFga, relation: string): Promise<string[]> => {
  const { authorization_model: named, authorization_models: latest } = await ask('authorization-models');
  const [model] = named === undefined ? recordsOf(latest) : [named];
  return recordsOf(isRecord(model) ? model.type_definitions : undefined).flatMap(({ type, relations }) =>
    isRecord(relations) && Object.hasOwn(relations, relation) ? [String(type)] : []
  );
};
