/**
 * What an organization connected at another service, such as its accounts at a provider's portal, with WorkOS as the only
 * record. An authorization resource of the type `integration` says that an account is connected, and an object of the
 * Vault holds its login, encrypted. The service where a person connects an account writes both; the Worker that signs in
 * with it only reads them.
 */
import { Type } from 'typebox';
import type { Static, TObject, TSchema } from 'typebox';

import { OperationError } from '../core/application/handler';
import type { RegisteredEnv } from '../core/application/handler';
import { standardErrors } from '../core/errors/errors';
import { ProjectError, isRecord } from '../core/internal/checks';
import { sha256Hex } from '../core/internal/identifiers';
import { secretText } from '../core/internal/secrets';
import type { Secret } from '../core/internal/secrets';
import { delay } from '../core/internal/wait';
import { reportUnexpected } from '../core/observability/telemetry';
import type { StaticDecode } from '../core/schemas/json-schema';
import { checkSchema } from '../core/schemas/validation';
import { everyRecord, workosClient } from './api';
import type { AskWorkos } from './api';

/** The type of the WorkOS resource that stands for a connected account. */
const RESOURCE_TYPE = 'integration';
/** How long the cache may say that an account is connected: the least Workers KV keeps anything. */
const CACHE_SECONDS = 60;
/** How often WorkOS is asked in all when it does not answer, the first wait between two times, and the time for it all. */
const RETRY = { attempts: 3, waitMs: 250, timeoutMs: 10_000 };

/** The id of a connection, as the input of an operation names it: the id of its WorkOS resource. */
export const ConnectionId = Type.String({
  pattern: '^[0-9A-Za-z_]{1,64}$',
  title: 'Account',
  description: 'The connected account to use, by its id. Needed only when the organization has several.',
});

/** A connection as the cache holds it. */
const Connection = Type.Object({
  id: ConnectionId,
  key: Type.String({ pattern: '^(?:\\.[0-9a-f]{16})?$' }),
  updatedAt: Type.String({ minLength: 1 }),
});
/**
 * An account the organization connected. `key` tells it apart in every name kept of it: empty for the first one, and a dot
 * and the start of its digest for any other.
 */
export type Connection = Static<typeof Connection>;

/** The errors of `errors.ts` a call answers when it names no connection it can use. */
export interface ConnectionErrors {
  /** The organization has not connected the account it names, or any. */
  readonly CONNECTION_NOT_FOUND: () => Error;
  /** The organization has several and the call names none. */
  readonly CONNECTION_REQUIRED: () => Error;
}

/** Whose connections, and how this Worker reads them. */
export interface WorkosConnectionsOptions<E> {
  /**
   * The name connections to the provider are recorded under. The resource of an organization's first one has it as its
   * external id, and any other adds its key.
   */
  provider: string;
  /** The WorkOS API key, a Worker secret or one of a Secrets Store: `(env) => env.WORKOS_API_KEY`. */
  apiKey: (env: E) => Secret | Promise<Secret>;
  /**
   * Keeps for a minute what each organization has connected. That it has nothing is never kept, and a cache that fails
   * changes nothing. Without it, WorkOS is asked on every call.
   */
  cache?: (env: E) => Pick<KVNamespace, 'get' | 'put'> | undefined;
}

/** The connections of one organization. What WorkOS does not answer throws `UPSTREAM_UNAVAILABLE`. */
export interface OrganizationConnections {
  /** All of them. */
  readonly list: (options?: {
    /**
     * Asks WorkOS whatever the cache holds, as a page does right after the person connected an account.
     *
     * @default false
     */
    fresh?: boolean;
  }) => Promise<Connection[]>;
  /** The one a call uses: the one it names, or the only one. The cache may still hold one that was just removed. */
  readonly choose: (connectionId: string | undefined, errors: ConnectionErrors) => Promise<Connection>;
  /** The one with this id if it is connected now, never from the cache. */
  readonly current: (connectionId: string) => Promise<Connection | undefined>;
}

/**
 * Asks again what WorkOS did not answer, as its own SDK does: every question here only reads. The caller learns only that a
 * service is unavailable, so the log says why.
 */
const persistently =
  (key: () => Promise<string>): AskWorkos =>
  async (path, question) => {
    const signal = AbortSignal.timeout(RETRY.timeoutMs);
    for (let attempt = 1; ; attempt += 1) {
      try {
        return await workosClient(await key(), signal)(path, { ...question, repeat: false });
      } catch (error) {
        if (attempt === RETRY.attempts || signal.aborted) {
          reportUnexpected(error, 'workos');
          throw new OperationError(standardErrors.upstreamUnavailable.create());
        }
        await delay(attempt * RETRY.waitMs, signal);
      }
    }
  };

/** JSON someone else wrote, or undefined when it is not. The error of reading it may quote a secret, so it stays here. */
const parsed = (text: unknown): unknown => {
  try {
    return JSON.parse(String(text));
  } catch {
    return undefined;
  }
};

/** The connection a WorkOS resource stands for, or none when it is not one of this provider and organization. */
const connectionOf = (
  { id, external_id: externalId, updated_at: updatedAt, ...resource }: Readonly<Record<string, unknown>>,
  provider: string,
  organizationId: string
): Connection[] => {
  const isOwn = resource.organization_id === organizationId && resource.resource_type_slug === RESOURCE_TYPE;
  if (!isOwn || typeof externalId !== 'string' || !externalId.startsWith(provider)) {
    return [];
  }
  // The form of the key is what tells the first connection of `acme-billing` from another one of `acme`.
  const connection = checkSchema(Connection, { id, key: externalId.slice(provider.length), updatedAt });
  return connection.success ? [connection.data] : [];
};

/**
 * What organizations connected at one provider.
 *
 * @see [docs/guides/workos.md](https://github.com/getarbol/nube/blob/main/docs/guides/workos.md)
 * @example
 * // lib/connections.ts
 * export const connections = workosConnections({ provider: 'acme', apiKey: (env) => env.WORKOS_API_KEY });
 * // In a handler that lists CONNECTION_NOT_FOUND and CONNECTION_REQUIRED in its errors:
 * const connection = await connections.of(env, principal.organizationId).choose(input.connectionId, errors);
 */
export const workosConnections = <E = RegisteredEnv>({
  provider,
  apiKey,
  cache,
}: WorkosConnectionsOptions<E>): { of: (env: E, organizationId: string) => OrganizationConnections } => ({
  of(env, organizationId) {
    const ask = persistently(async () => await secretText('workosConnections: apiKey', await apiKey(env)));
    const kept = cache?.(env);
    const name = `integration:${provider}:${organizationId}`;

    const remembered = async (): Promise<Connection[]> => {
      const text = await kept?.get(name).catch(() => null);
      const connections = checkSchema(Type.Array(Connection), parsed(text));
      return connections.success ? connections.data : [];
    };

    const list = async ({ fresh = false } = {}): Promise<Connection[]> => {
      const known = fresh ? [] : await remembered();
      if (known.length) {
        return known;
      }
      const resources = await everyRecord(ask, '/authorization/resources', {
        filters: { organization_id: organizationId, resource_type_slug: RESOURCE_TYPE },
      });
      const connections = resources.flatMap((resource) => connectionOf(resource, provider, organizationId));
      if (connections.length && !fresh) {
        await kept
          ?.put(name, JSON.stringify(connections), { expirationTtl: CACHE_SECONDS })
          .catch(() => undefined);
      }
      return connections;
    };

    return {
      list,
      async choose(connectionId, errors) {
        const connections = await list();
        if (connectionId === undefined && connections.length > 1) {
          throw errors.CONNECTION_REQUIRED();
        }
        const chosen = connections.find(({ id }) => connectionId === undefined || id === connectionId);
        if (!chosen) {
          throw errors.CONNECTION_NOT_FOUND();
        }
        return chosen;
      },
      async current(connectionId) {
        const connections = await list({ fresh: true });
        return connections.find(({ id }) => id === connectionId);
      },
    };
  },
});

/** Whose logins, and what makes one an account. */
export interface WorkosLoginsOptions<E, L extends TSchema> extends WorkosConnectionsOptions<E> {
  /** What the provider signs in with. */
  login: L;
  /**
   * What makes a login one account: the organization, and what of the login stays when its password changes. Without the
   * organization, two that share a user at the provider would share the account.
   */
  identity: (organizationId: string, login: StaticDecode<L>) => readonly unknown[];
}

/** A login and the account it opens, as a digest that a new password keeps. */
export interface VerifiedLogin<Login> {
  /** The digest of what `identity` answers: the same for the same account, whatever its password. */
  readonly account: string;
  /** The login itself, a secret: only the service that seals it receives it. */
  readonly login: Login;
}

/** A login the Vault holds, with its object and version, which change whenever it is sealed again. */
export interface SealedLogin<Login> extends VerifiedLogin<Login> {
  /** The Vault's object and its version. A session kept under them ends when the login is sealed again. */
  readonly revision: readonly [object: string, version: string];
}

/** The logins of one organization, beside its connections. */
export interface OrganizationLogins<Login> extends OrganizationConnections {
  /** The login of a connection, or undefined when the Vault holds none. One that is not this very account's throws. */
  readonly login: (connection: Pick<Connection, 'key'>) => Promise<SealedLogin<Login> | undefined>;
  /** The connection an account has or, with no id, the one that connecting it would make. */
  readonly opened: (account: string) => Promise<
    Pick<Connection, 'key'> & {
      /** The connection's id, or null when the account is not connected. */
      readonly id: string | null;
    }
  >;
}

/** The digest that stands for an account wherever its login is not needed. */
const Account = Type.String({
  pattern: '^[0-9a-f]{64}$',
  description:
    'The account the login opens, as a digest. It holds no part of the login, and a new password keeps it.',
});

/** The logins of one provider. Its type is written out so that a project's own `Env` reaches the options as they are typed. */
export interface WorkosLogins<E, L extends TSchema> {
  /** The name its connections are recorded under. */
  readonly provider: string;
  /** The output of the operation that proves a login. */
  readonly VerifiedLogin: TObject<{
    account: typeof Account;
    login: ReturnType<typeof Type.With<L, { readonly description: string }>>;
  }>;
  /** What that operation answers about a login it has just proven. */
  readonly verified: (
    organizationId: string,
    login: StaticDecode<L>
  ) => Promise<VerifiedLogin<StaticDecode<L>>>;
  /** What one organization connected. */
  readonly of: (env: E, organizationId: string) => OrganizationLogins<StaticDecode<L>>;
}

/**
 * The logins organizations connected at one provider, which the Vault holds as `<provider>-<organization id>`, with the key
 * of the connection. `VerifiedLogin` is the output of the operation that proves a login, and `verified` its answer: the
 * service that connects the account seals it as it is.
 *
 * @see [docs/guides/workos.md](https://github.com/getarbol/nube/blob/main/docs/guides/workos.md)
 * @example
 * // lib/logins.ts
 * export const logins = workosLogins({
 *   provider: 'acme',
 *   apiKey: (env) => env.WORKOS_API_KEY,
 *   login: Login,
 *   identity: (organizationId, { username }) => ['acme', organizationId, username],
 * });
 *
 * // In a handler:
 * const own = logins.of(env, principal.organizationId);
 * const sealed = await own.login(await own.choose(input.connectionId, errors));
 */
export const workosLogins = <L extends TSchema, E = RegisteredEnv>(
  options: WorkosLoginsOptions<E, L>
): WorkosLogins<E, L> => {
  type Login = StaticDecode<L>;
  const { provider, apiKey, identity } = options;
  const connections = workosConnections(options);
  const Envelope = Type.Object({ account: Account, login: Type.Unknown() }, { additionalProperties: false });

  const digest = async (organizationId: string, login: Login): Promise<string> =>
    await sha256Hex(JSON.stringify(identity(organizationId, login)));

  /** The login a Vault object holds when its name, its organization and its account are all the ones asked for. */
  const ownLogin = async (
    stored: Readonly<Record<string, unknown>>,
    name: string,
    organizationId: string
  ): Promise<SealedLogin<Login> | undefined> => {
    const envelope = checkSchema(Envelope, parsed(stored.value));
    const login = envelope.success ? checkSchema(options.login, envelope.data.login) : envelope;
    if (!envelope.success || !login.success || stored.name !== name || !isRecord(stored.metadata)) {
      return undefined;
    }
    const { context, version_id: version, updated_at: updatedAt } = stored.metadata;
    const account = await digest(organizationId, login.data);
    const isOwn =
      envelope.data.account === account &&
      isRecord(context) &&
      context.organization_id === organizationId &&
      context.account === account;
    const revision = [
      String(stored.id),
      // An empty version tells no two seals apart, so it is none.
      typeof version === 'string' && version ? version : Temporal.Instant.from(String(updatedAt)).toString(),
    ] as const;
    return isOwn ? { account, login: login.data, revision } : undefined;
  };

  return {
    provider,
    VerifiedLogin: Type.Object(
      {
        account: Account,
        login: Type.With(options.login, { description: 'The login that was proven, as it is to be sealed.' }),
      },
      { additionalProperties: false }
    ),
    async verified(organizationId: string, login: Login): Promise<VerifiedLogin<Login>> {
      return { account: await digest(organizationId, login), login };
    },
    of(env: E, organizationId: string): OrganizationLogins<Login> {
      const own = connections.of(env, organizationId);
      const ask = persistently(async () => await secretText('workosLogins: apiKey', await apiKey(env)));

      /** What the Vault holds for a connection: `null` for nothing, and no login for one that is not this account's. */
      const held = async ({ key }: Pick<Connection, 'key'>) => {
        const name = `${provider}-${organizationId}${key}`;
        const stored = await ask(`/vault/v1/kv/name/${encodeURIComponent(name)}`, { mayBeAbsent: true });
        return stored && { login: await ownLogin(stored, name, organizationId) };
      };
      const login: OrganizationLogins<Login>['login'] = async (connection) => {
        const sealed = await held(connection);
        if (sealed && !sealed.login) {
          throw new ProjectError(`The Vault holds something other than a login of this ${provider} account.`);
        }
        return sealed?.login;
      };

      return {
        ...own,
        login,
        async opened(account) {
          const all = await own.list({ fresh: true });
          const key = `.${account.slice(0, 16)}`;
          const named = all.find((connection) => connection.key === key);
          // The key of the first connection says nothing of its account, so its login does. One that cannot be read is of
          // no known account, and stops nobody from connecting another.
          const first = named ? undefined : all.find((connection) => connection.key === '');
          const sealed = first && (await held(first));
          return (
            named ??
            (first && sealed?.login?.account === account ? first : { id: null, key: all.length ? key : '' })
          );
        },
      };
    },
  };
};
