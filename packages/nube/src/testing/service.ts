/**
 * What every stand-in for a service shares: the `fetch` of a test, and an API that answers by its routes, to
 * whoever brings its key, until the test says that it is down.
 */
import type { AccessHolder } from '../core/execution/access-check';
import type { ResourceName } from '../core/execution/policy';

/** Whoever answers a request of a test, or undefined for one it knows nothing of. */
export type TestAnswer = (request: Request) => Response | undefined | Promise<Response | undefined>;

/**
 * The `fetch` of a test: `answer` takes the requests it knows and `others` every other. Without `others`, a
 * request to anyone else fails as it does without a network.
 */
export const createTestFetch =
  (answer: TestAnswer) =>
  (others?: (request: Request) => Response | Promise<Response>) =>
  async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const request = new Request(input, init);
    const known = await answer(request);
    if (!known && !others) {
      throw new TypeError(`Nothing answers ${request.method} ${request.url} in this test.`);
    }
    return known ?? (await others?.(request)) ?? new Response(null, { status: 404 });
  };

/**
 * What a request says: the parts of its address that a route names, its query, and the texts of its JSON or
 * its form.
 */
export type Asked = Readonly<Record<string, string | undefined>>;
/** What a service holds for a question: an object, a status alone, or undefined for what it does not know. */
type Held = object | number | undefined;
/** Its addresses, such as `/organizations/{organization}/groups/{group}`, and what it answers at each. */
export type TestRoutes = Readonly<Record<string, (asked: Asked, sent: unknown) => Held>>;

/** What a request sends: its JSON, or its form. */
const readSent = async (request: Request): Promise<Asked> => {
  const text = await request.text();
  const isForm = request.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded');
  return isForm ? Object.fromEntries(new URLSearchParams(text)) : (JSON.parse(text || '{}') as Asked);
};

/** What asks the route at an address with all that a request says, or undefined when no route is there. */
export const findRoute = (routes: TestRoutes, address: string) => {
  for (const [route, answer] of Object.entries(routes)) {
    const pattern = route.replaceAll(/\{(\w+)\}/gv, String.raw`(?<$1>[^\/]+)`);
    const named = new RegExp(`^${pattern}$`, 'v').exec(address);
    if (named) {
      const parts: Asked = Object.fromEntries(
        Object.entries(named.groups ?? {}).map(([name, part]) => [name, decodeURIComponent(part)]),
      );
      return async (request: Request): Promise<Held> => {
        const query = Object.fromEntries(new URL(request.url).searchParams);
        const sent = await readSent(request);
        return answer({ ...query, ...sent, ...parts }, sent);
      };
    }
  }
  return undefined;
};

/** Whether a request brings this key. */
export const hasKey = (request: Request, key: string): boolean =>
  request.headers.get('authorization') === `Bearer ${key}`;

/** Answers a question to a service with what it holds: it is noted in `asked`, and is a 503 while it is down. */
export const answerQuestion = async (
  request: Request,
  { asked, outage }: { asked: string[]; outage: { readonly isDown: boolean } },
  find: () => Held | Promise<Held>,
): Promise<Response | undefined> => {
  asked.push(`${request.method} ${new URL(request.url).pathname}`);
  const held = outage.isDown ? 503 : await find();
  return typeof held === 'number' ? new Response(null, { status: held }) : held && Response.json(held);
};

/** Gives somebody their one role on a resource before a test starts. */
export type GrantRole = (
  /** The type of the resource, as `policy.ts` names it. */
  resource: ResourceName,
  /** The project's own id of the resource. */
  id: string,
  /** Who is given the role, `{ user }` or `{ group }`. A person is a member from then on. */
  grant: AccessHolder & {
    /** Which of `roles`. */
    role: string;
  },
) => void;
