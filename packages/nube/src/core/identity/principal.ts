/** Verified actor and organization shared by every transport. */
import { Type } from 'typebox';
import type { Static } from 'typebox';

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
export type Principal = Static<typeof Principal>;
/** The id of the OAuth client a token was issued to, its `client_id`. */
const ClientId = Type.String({ minLength: 1, maxLength: 255 });
/**
 * What a verified token grants: the principal without a request id, its scopes and, for an OAuth token, the
 * client it was issued to. Whether the caller is a person or a service is `actorKind` alone. A `principal` or
 * `apiKey` of `verifier.ts` returns this shape.
 */
export const TokenPrincipal = Type.Object(
  {
    ...Type.Omit(Principal, ['requestId']).properties,
    scopes: Type.Array(Type.String({ maxLength: 255 }), { maxItems: 1000 }),
    clientId: Type.Optional(ClientId),
  },
  { additionalProperties: false }
);
/** What a verified token grants. */
export type TokenPrincipal = Static<typeof TokenPrincipal>;
/** The claims of a verified token, as its issuer signed them. */
export type Claims = Readonly<Record<string, unknown>>;
/**
 * An admitted caller: its principal and the claims handlers read, those of a token the issuer signed or the ones an
 * `apiKey` or `accessToken` of `verifier.ts` answers with it.
 */
export type Admitted = TokenPrincipal & { claims?: Claims };
