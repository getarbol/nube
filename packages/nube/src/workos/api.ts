/** WorkOS's API as identity and access ask it: one bounded JSON request with the environment's key. */
import { askService, everyPage, recordsOf } from '../access/service';
import { isRecord } from '../core/internal/checks';

const API = 'https://api.workos.com';
/** How many objects one page of a list holds, the most WorkOS answers. */
const PAGE_SIZE = '100';
/** A membership's id, as WorkOS issues it. */
const MEMBERSHIP = /^om_[A-Za-z0-9]+$/;

/** A secret of the Worker: its text, or the Secrets Store binding that reads it. */
export type Secret = string | { readonly get: () => Promise<string> };

/** The text of the secret `name` says, refused when it holds none. */
export const secretText = async (name: string, secret: Secret | undefined): Promise<string> => {
  const text = typeof secret === 'object' ? await secret.get() : secret;
  if (!text) {
    throw new TypeError(`${name} answered no secret.`);
  }
  return text;
};

/** What a request asks beside its path. */
interface Question {
  /** The JSON of a POST; without one it is a GET. */
  body?: object;
  /** Whether WorkOS may not know what is asked about: a 404 is then `null`, and an error otherwise. */
  mayBeAbsent?: boolean;
}

/** The JSON object WorkOS answers at a path, or `null` for what may be absent and is. */
export type AskWorkos = (
  path: string,
  question?: Question
) => Promise<Readonly<Record<string, unknown>> | null>;

/** Asks WorkOS as the environment `key` belongs to. */
export const workosClient =
  (key: string, signal: AbortSignal): AskWorkos =>
  async (path, { body, mayBeAbsent = false } = {}) =>
    await askService(
      `${API}${path}`,
      {
        method: body ? 'POST' : 'GET',
        headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
        ...(body ? { body: JSON.stringify(body) } : {}),
        signal,
      },
      mayBeAbsent ? [404] : []
    );

/** Every object of a list WorkOS answers in pages, or none for a list that may be absent and is. */
export const everyRecord = async (
  ask: AskWorkos,
  path: string,
  { filters, mayBeAbsent = false }: { filters: Readonly<Record<string, string>>; mayBeAbsent?: boolean }
): Promise<Readonly<Record<string, unknown>>[]> =>
  await everyPage(async (after) => {
    const query = new URLSearchParams({ ...filters, limit: PAGE_SIZE, ...(after ? { after } : {}) });
    const answer = await ask(`${path}?${query}`, { mayBeAbsent });
    if (!answer && after) {
      throw new Error('WorkOS lost the list between two of its pages.');
    }
    const page = answer?.list_metadata;
    return {
      found: answer ? recordsOf(answer.data) : [],
      next: isRecord(page) && typeof page.after === 'string' ? page.after : undefined,
    };
  });

/** Whether a value is a membership's id. */
export const isMembershipId = (value: unknown): value is string =>
  typeof value === 'string' && MEMBERSHIP.test(value);

/** A membership as WorkOS answers it. */
export type Membership = Readonly<Record<string, unknown>> & { readonly id: string };

/** A person's active membership of one organization, or undefined when it has none. */
export const activeMembership = async (
  ask: AskWorkos,
  { userId, organizationId }: { userId: string; organizationId: string }
): Promise<Membership | undefined> => {
  const query = new URLSearchParams({ user_id: userId, organization_id: organizationId, statuses: 'active' });
  const answer = await ask(`/user_management/organization_memberships?${query}`);
  const found = recordsOf(answer?.data).find(
    ({ status, user_id: member, organization_id: organization }) =>
      status === 'active' && member === userId && organization === organizationId
  );
  return found && isMembershipId(found.id) ? { ...found, id: found.id } : undefined;
};
