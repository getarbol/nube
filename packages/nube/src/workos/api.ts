/** WorkOS's API as identity and access ask it: one bounded JSON request with the environment's key. */
import { isId } from '../access/claims';
import { askService, everyPage, readRecords } from '../access/service';
import type { Principal } from '../core/identity/principal';
import { hasDotSegment, isRecord, ProjectError } from '../core/internal/checks';

/** Where WorkOS answers. */
const API = 'https://api.workos.com';
/** How many objects one page of a list holds, the most WorkOS answers. */
const PAGE_SIZE = '100';
/** A membership's id, as WorkOS issues it. */
const MEMBERSHIP = /^om_[A-Za-z0-9]+$/v;

/** What a request asks beside its path. */
interface Question {
  /** A POST when there is a body and a GET when there is none, unless it says otherwise. */
  method?: 'PATCH' | 'PUT' | 'DELETE';
  /** The JSON of a request that has one. */
  body?: object;
  /** Whether WorkOS may not know what is asked about: a 404 is then `null`, and an error otherwise. */
  mayBeAbsent?: boolean;
  /** Whether WorkOS may already hold what is created: a 409 is then `null`, and an error otherwise. */
  mayExist?: boolean;
  /**
   * Whether WorkOS is asked once more when it is out of reach: a GET is, and any other that ends the same
   * when repeated.
   */
  repeat?: boolean;
}

/** The JSON object WorkOS answers at a path, or `null` for what may be absent, or there already, and is. */
export type AskWorkos = (
  path: string,
  question?: Question,
) => Promise<Readonly<Record<string, unknown>> | null>;

/** Asks WorkOS as the environment `key` belongs to. */
export const workosClient =
  (key: string, signal: AbortSignal): AskWorkos =>
  async (path, { body, method = body ? 'POST' : 'GET', mayBeAbsent, mayExist, repeat } = {}) => {
    // An id of `.` or `..` names nothing WorkOS has, and its address would be another's.
    if (hasDotSegment(path)) {
      if (mayBeAbsent) {
        return null;
      }
      throw new ProjectError('An id of "." or ".." names nothing in WorkOS.');
    }
    return await askService(
      `${API}${path}`,
      {
        method,
        headers: { authorization: `Bearer ${key}`, ...(body ? { 'content-type': 'application/json' } : {}) },
        ...(body ? { body: JSON.stringify(body) } : {}),
        signal,
      },
      { absent: [...(mayBeAbsent ? [404] : []), ...(mayExist ? [409] : [])], repeat },
    );
  };

/**
 * Every object of a list WorkOS answers in pages. The order is stated, since the default has the next page in
 * `before` and this follows `after` (https://workos.com/docs/reference/fga/access-check/list-resources).
 */
export const everyRecord = async (
  ask: AskWorkos,
  path: string,
  {
    filters,
    mayBeAbsent = false,
  }: { filters?: Readonly<Record<string, string>>; mayBeAbsent?: boolean } = {},
): Promise<Readonly<Record<string, unknown>>[]> =>
  await everyPage(async (after) => {
    const query = new URLSearchParams({
      ...filters,
      order: 'desc',
      limit: PAGE_SIZE,
      ...(after ? { after } : {}),
    });
    const answer = await ask(`${path}?${query}`, { mayBeAbsent });
    if (!answer && after) {
      throw new ProjectError('WorkOS lost the list between two of its pages.');
    }
    const page = answer?.list_metadata;
    return {
      found: answer ? readRecords(answer.data) : [],
      next: isRecord(page) && typeof page.after === 'string' ? page.after : undefined,
    };
  });

/** Whether a value is a membership's id. */
export const isMembershipId = (value: unknown): value is string => isId(MEMBERSHIP, value);

/** A membership as WorkOS answers it. */
export type Membership = Readonly<Record<string, unknown>> & { readonly id: string };

/** A person, and the organization they may be a member of. */
type Member = Pick<Principal, 'actorId' | 'organizationId'>;

/** A person's membership of one organization in one of `statuses`, or undefined when it has none. */
const findMembership = async (
  ask: AskWorkos,
  { actorId, organizationId }: Member,
  statuses: readonly string[],
): Promise<Membership | undefined> => {
  const query = new URLSearchParams({
    user_id: actorId,
    organization_id: organizationId,
    statuses: statuses.join(','),
  });
  const answer = await ask(`/user_management/organization_memberships?${query}`);
  const found = readRecords(answer?.data).find(
    ({ status, user_id: member, organization_id: organization }) =>
      statuses.includes(String(status)) && member === actorId && organization === organizationId,
  );
  return found && isMembershipId(found.id) ? { ...found, id: found.id } : undefined;
};
/** A person's active membership of one organization, or undefined when it has none. */
export const activeMembership = async (ask: AskWorkos, member: Member): Promise<Membership | undefined> =>
  await findMembership(ask, member, ['active']);
/**
 * A person's membership of one organization, active or not: one that is not keeps its roles for when it is
 * again.
 */
export const anyMembership = async (ask: AskWorkos, member: Member): Promise<Membership | undefined> =>
  await findMembership(ask, member, ['active', 'inactive', 'pending']);
