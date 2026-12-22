/**
 * Reads one organization's credential from its own store, such as a Durable Object per organization, and
 * checks that it belongs to that organization.
 */
import type { Static, TSchema } from 'typebox';

import { standardErrors } from '../core/errors/errors';
import type { Failure } from '../core/errors/errors';
import { err, ok } from '../core/errors/result';
import type { Result } from '../core/errors/result';
import type { Principal } from '../core/identity/principal';
import { parseInput } from '../core/schemas/validation';

/**
 * Reads the caller's organization credential, for a `.derive()` that prepares it: `accounts.getByName`
 * addresses the organization's own store by its id (a Durable Object namespace, for example), whose
 * `readCredential` answers the credential.
 */
export const credentials = async <Schema extends TSchema>(options: {
  principal: Principal;
  accounts: {
    getByName: (name: string) => {
      readCredential: (organizationId: string) => Promise<Result<unknown, Failure>>;
    };
  };
  schema: Schema;
}): Promise<Result<{ credential: Static<Schema> }, Failure>> => {
  const { organizationId } = options.principal;
  const stored = await options.accounts.getByName(organizationId).readCredential(organizationId);
  if (!stored.ok) {
    return stored;
  }
  const parsed = parseInput(options.schema, stored.value);
  // A credential is the organization's own: one that names another organization, or none, is never handed on.
  const owner = parsed.ok ? (parsed.value as { organizationId?: unknown } | null)?.organizationId : undefined;
  if (!parsed.ok || owner !== organizationId) {
    return err(standardErrors.internal.create());
  }
  return ok({ credential: parsed.value });
};
