/** Verified actor and organization shared by every transport. */
import { Type } from 'typebox';

import { isRecord } from '../internal/checks';
import { OrganizationId, Uuid } from '../schemas/fields';

/**
 * Who calls, as every operation receives it: the actor, its kind, its verified organization and the request
 * id.
 */
export const Principal = Type.Object(
  {
    actorId: Type.String({ minLength: 1, maxLength: 255 }),
    actorKind: Type.Union([Type.Literal('user'), Type.Literal('service')]),
    organizationId: OrganizationId,
    requestId: Uuid,
  },
  { additionalProperties: false }
);
/** Who calls: the actor, its kind, its organization and the request id. */
export type Principal = {
  /** The id of who calls, as the issuer names it: a person's or a service's. */
  actorId: string;
  /** Whether a person calls or a service. An operation admits both unless its `actorKinds` says otherwise. */
  actorKind: 'user' | 'service';
  /** The organization the caller acts in: every query filters by it. */
  organizationId: string;
  /** The id of this request, which its answer and its log lines carry. */
  requestId: string;
};
/** The id of the OAuth client a token was issued to, its `client_id`. */
const ClientId = Type.String({ minLength: 1, maxLength: 255 });
/** The words for what a caller may present. */
export const CREDENTIALS = ['session', 'consent', 'machine', 'api_key'] as const;
/**
 * What a caller presented: a person's `session` in your own web app, the `consent` a person gave an application, such as an
 * MCP client, the token of a `machine`, or an `api_key`. The same scopes may come by any of them.
 */
export type Credential = (typeof CREDENTIALS)[number];
/** What a caller of each kind presents: a person signs in or allows an application, a machine is a service, a key is either's. */
const PRESENTED: Readonly<Record<Principal['actorKind'], readonly Credential[]>> = {
  user: ['session', 'consent', 'api_key'],
  service: ['machine', 'api_key'],
};
/** The credentials an operation can be called with: those it takes, of any when it states none, that its kinds of caller present. */
export const usableCredentials = ({
  credentials = CREDENTIALS,
  actorKinds = ['user', 'service'],
}: {
  credentials?: readonly Credential[] | undefined;
  actorKinds?: readonly Principal['actorKind'][] | undefined;
}): Credential[] =>
  credentials.filter((credential) => actorKinds.some((kind) => PRESENTED[kind].includes(credential)));
/**
 * What a verified token grants: the principal without a request id, its scopes, for an OAuth token the client it was issued
 * to and, when who verified it can tell, what it is. Whether the caller is a person or a service is `actorKind` alone. A
 * `principal` or `apiKey` of `verifier.ts` returns this shape.
 */
export const TokenPrincipal = Type.Object(
  {
    ...Type.Omit(Principal, ['requestId']).properties,
    scopes: Type.Array(Type.String({ maxLength: 255 }), { maxItems: 1000 }),
    clientId: Type.Optional(ClientId),
    credential: Type.Optional(Type.Enum([...CREDENTIALS])),
  },
  { additionalProperties: false }
);
/** What a verified credential grants: who calls and the scopes it holds, which `verifier.ts` answers. */
export type TokenPrincipal = {
  /** The id of who calls, as the issuer names it: a person's or a service's. */
  actorId: string;
  /** Whether a person calls or a service. */
  actorKind: 'user' | 'service';
  /** The organization the caller acts in: no call reads the data of another. */
  organizationId: string;
  /** The scopes the credential grants, each one whole: `notebook:notes:read`. `notebook:*` grants every one under it. */
  scopes: string[];
  /**
   * The OAuth client the token was issued to, or the id of an API key. Without it a handler receives no `authority`, and
   * `auth.permissions` is empty.
   */
  clientId?: string;
  /** What the caller presented. An operation that states its `credentials` refuses a caller of whom nobody says it. */
  credential?: Credential;
};
/** The claims of a verified token, as its issuer signed them. */
export type Claims = Readonly<Record<string, unknown>>;
/**
 * An admitted caller: its principal and the claims handlers read, those of a token the issuer signed or the ones an
 * `apiKey` or `accessToken` of `verifier.ts` answers with it.
 */
export type Admitted = TokenPrincipal & {
  /** What a handler reads as `claims`, and `features.ts` and `access.ts` decide by; empty for a caller without them. */
  claims?: Claims;
};
/**
 * A credential refused, and why: the name of the claim that is wrong, such as `azp`, or of the rule it breaks. For the log
 * alone: whoever presents the credential learns only that it is refused. The type takes a name written in the code, never a
 * text read from a claim.
 */
export const Refused = Type.Object(
  // A short lowercase word: an id, an address or a sentence, which a claim may hold, is none.
  { refused: Type.Unsafe<Lowercase<string>>(Type.String({ pattern: '^[a-z][a-z_]{0,31}$' })) },
  { additionalProperties: false }
);
/** A credential refused, and why. */
export type Refused = {
  /** The reason, in one word written in the code: `tenant`. It goes to the log, and nobody else learns it. */
  refused: Lowercase<string>;
};

/** Whether the answer about a credential refuses it and says why. */
export const isRefused = (answer: unknown): answer is Refused => isRecord(answer) && 'refused' in answer;

/**
 * Whether an operation admits what its caller presented, which is one of its `credentials` when it states them. A caller of
 * whom nobody said it is refused, and so is one that names no client: a handler has no authority to read for it.
 */
export const takesCredential = (
  { credentials }: { credentials?: readonly Credential[] | undefined },
  caller: Pick<TokenPrincipal, 'clientId' | 'credential'> | undefined
): boolean =>
  !credentials ||
  (caller?.clientId !== undefined &&
    caller.credential !== undefined &&
    credentials.includes(caller.credential));
