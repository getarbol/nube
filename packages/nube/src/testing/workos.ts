/**
 * WorkOS for a project's tests: one organization, every kind of caller `workosAuth` admits and the accounts the
 * organization connected, answered from memory in the shapes `/workos` reads.
 */
import { base64url } from 'jose';

import type { Claims } from '../core/identity/principal';
import type { VerifiedLogin } from '../workos/connections';
import { fetchOf } from './issuer';

/** Where `/workos` asks. */
const API = 'https://api.workos.com';
/** The claims of the synthetic callers: a person at the web app, and a machine, whose subject is its client. */
const PERSON = { sub: 'user_TEST', client_id: 'client_APP' };
const MACHINE = { sub: 'client_ROBOT', client_id: 'client_ROBOT' };

/** How many records a page holds when nobody says how many. */
const DEFAULT_LIMIT = 10;

/**
 * One page of a list, whose records go from the newest, as WorkOS answers it. The next page is in `after` when `order` is
 * `desc`. `normal`, the order of a list whose question states none, has it in `before`
 * (https://workos.com/docs/reference/fga/access-check/list-resources).
 */
export const pageOf = (records: readonly { id: string }[], query: URLSearchParams): object => {
  const next = (query.get('order') ?? 'normal') === 'normal' ? 'before' : 'after';
  const start = records.findIndex(({ id }) => id === query.get(next)) + 1;
  const end = start + Number(query.get('limit') ?? DEFAULT_LIMIT);
  const cursor = end < records.length ? records[end - 1]?.id : null;
  return { data: records.slice(start, end), list_metadata: { before: null, after: null, [next]: cursor } };
};

/** What the claims of a caller look like once WorkOS signed them. Nothing here is signed: `verify` knows it by heart. */
const tokenOf = (claims: Claims): string =>
  [{ alg: 'RS256', typ: 'JWT' }, claims, 'unsigned']
    .map((part) => base64url.encode(JSON.stringify(part)))
    .join('.');

/** What a test says of the organization. */
export interface TestWorkosOptions {
  /** What every caller is granted. */
  permissions: readonly string[];
  organizationId?: string;
}

/** The part of `workosLogins` that names an account and seals its login. */
export interface TestLogins<Login> {
  readonly provider: string;
  readonly verified: (organizationId: string, login: Login) => Promise<VerifiedLogin<Login>>;
}

/** An account the organization connected: its WorkOS resource and the object of the Vault that holds its login. */
interface TestConnection {
  readonly id: string;
  readonly externalId: string;
  readonly vaultName: string;
  readonly proof: VerifiedLogin<unknown>;
  /** How many times its login was sealed. */
  readonly version: number;
}

/**
 * Stands in for WorkOS in a test of a project that uses `/workos`. The verifier's API key path, the choice of an account
 * and the Vault run as in production; only a JWT's signature is taken for granted, as `verify` does.
 *
 * ```ts
 * const workos = createTestWorkos({ permissions: ['acme:orders:read'] });
 * await workos.connect(logins, { username: 'ana', password: 'secret' });
 * vi.stubGlobal('fetch', workos.fetch(acmePortal));
 * const handler = createTestHandler(app, { ...worker.http, verify: workos.verify });
 * const headers = { authorization: `Bearer ${workos.tokens.session}` };
 * ```
 */
export const createTestWorkos = ({ permissions, organizationId = 'org_TEST' }: TestWorkosOptions) => {
  const connections = new Map<string, TestConnection>();
  const asked: string[] = [];
  const outage = { isDown: false };
  const scope = permissions.join(' ');
  const callers = {
    session: { ...PERSON, org_id: organizationId, sid: 'session_TEST', permissions: [...permissions] },
    consent: { ...PERSON, org_id: organizationId, sid: 'app_consent_TEST', scope },
    machine: { ...MACHINE, org_id: organizationId, scope },
  };
  const owners: Readonly<Record<string, object>> = {
    sk_test_organization: { type: 'organization', id: organizationId },
    sk_test_user: { type: 'user', id: PERSON.sub, organization_id: organizationId },
  };
  /** The bearer token of each kind of caller. */
  const tokens = {
    session: tokenOf(callers.session),
    consent: tokenOf(callers.consent),
    machine: tokenOf(callers.machine),
    organizationKey: 'sk_test_organization',
    userKey: 'sk_test_user',
  };
  const signed = new Map<string, Claims>([
    [tokens.session, callers.session],
    [tokens.consent, callers.consent],
    [tokens.machine, callers.machine],
  ]);

  const resourceOf = ({ id, externalId }: TestConnection) => ({
    id,
    external_id: externalId,
    organization_id: organizationId,
    resource_type_slug: 'integration',
    updated_at: '2026-01-01T00:00:00.000Z',
  });

  const vaultObject = (name: string): object | undefined => {
    const connection = [...connections.values()].find(({ vaultName }) => vaultName === name);
    return (
      connection && {
        id: `secret_${connection.id}`,
        name,
        value: JSON.stringify(connection.proof),
        metadata: {
          context: { organization_id: organizationId, account: connection.proof.account },
          version_id: `version_${connection.version}`,
          updated_at: '2026-01-01T00:00:00.000Z',
        },
      }
    );
  };

  const validated = ({ value }: { value?: string }): object => {
    const owner = owners[value ?? ''];
    return { api_key: owner ? { id: 'api_key_TEST', owner, permissions: [...permissions] } : null };
  };

  /** What WorkOS holds at a path of its API, or undefined for nothing. */
  const heldAt = ({ pathname: path, searchParams: query }: URL, sent: string): object | undefined => {
    if (path.startsWith('/vault/v1/kv/name/')) {
      return vaultObject(decodeURIComponent(path.slice('/vault/v1/kv/name/'.length)));
    }
    if (path.endsWith('/role_assignments')) {
      return pageOf([], query);
    }
    const membership = {
      id: 'om_TEST',
      user_id: PERSON.sub,
      organization_id: organizationId,
      status: 'active',
      role: { slug: 'member' },
    };
    const role = { slug: 'member', resource_type_slug: 'organization', permissions: [...permissions] };
    const answers: Readonly<Record<string, () => object>> = {
      '/authorization/resources': () => pageOf([...connections.values()].map(resourceOf).toReversed(), query),
      '/api_keys/validations': () => validated(JSON.parse(sent)),
      '/user_management/organization_memberships': () => pageOf([membership], query),
      // WorkOS answers this list whole.
      [`/authorization/organizations/${organizationId}/roles`]: () => ({ data: [role] }),
    };
    return answers[path]?.();
  };

  /** What WorkOS answers a request, or undefined for a request to anyone else. */
  const answer = async (request: Request): Promise<Response | undefined> => {
    const url = new URL(request.url);
    if (url.origin !== API) {
      return undefined;
    }
    asked.push(`${request.method} ${url.pathname}`);
    if (outage.isDown) {
      return new Response(null, { status: 503 });
    }
    const held = heldAt(url, await request.text());
    return held ? Response.json(held) : new Response(null, { status: 404 });
  };

  return {
    organizationId,
    tokens,
    /** Every question WorkOS was asked, as `GET /authorization/resources`. */
    asked,
    /** `outage.isDown = true` makes WorkOS answer 503 until it is false again. */
    outage,
    /** For `createTestHandler`: the claims of a session, a consent or a machine. */
    verify: (token: string): Promise<Claims | null> => Promise.resolve(signed.get(token) ?? null),
    /**
     * Connects an account as the service where a person does it, and answers the connection's id. Connecting it again seals
     * the new login over the old one.
     */
    async connect<Login>({ provider, verified }: TestLogins<Login>, login: Login): Promise<string> {
      const proof = await verified(organizationId, login);
      const known = [...connections.values()].find(
        ({ externalId, proof: { account } }) => externalId.startsWith(provider) && account === proof.account
      );
      const isFirst = ![...connections.values()].some(({ externalId }) => externalId === provider);
      const key = isFirst ? '' : `.${proof.account.slice(0, 16)}`;
      const connection = known ?? {
        id: `resource_${crypto.randomUUID().replaceAll('-', '')}`,
        externalId: `${provider}${key}`,
        vaultName: `${provider}-${organizationId}${key}`,
        version: 0,
      };
      connections.set(connection.id, { ...connection, proof, version: connection.version + 1 });
      return connection.id;
    },
    /** Removes the account a connection's id names, and its login. */
    disconnect: (connectionId: string): boolean => connections.delete(connectionId),
    /**
     * The `fetch` of a test: WorkOS answers its own requests and `others` every other. Without `others`, a request to anyone
     * else fails as it does without a network.
     */
    fetch: fetchOf(answer),
  };
};
