import { defineAuth, defineScopes } from '@arbol-ai/nube';
import { apiKey, matchesSecret } from '@arbol-ai/nube/api-key';

/** What a caller may do here: `Scope.AFFILIATIONS_READ` and `Scope.AUTHORIZATIONS_READ`. */
export const Scope = defineScopes('payer', { affiliations: ['read'], authorizations: ['read'] });

/** Admits the key of the clinic. A key works at any address, so a branch's Preview takes it too. */
export default defineAuth({
  apiKey: apiKey({
    prefix: 'payer_',
    verify: async (key, env) =>
      (await matchesSecret(key, env.PAYER_API_KEY))
        ? {
            actorKind: 'service',
            actorId: 'clinic',
            clientId: 'clinic',
            organizationId: 'org_example',
            scopes: [Scope.AFFILIATIONS_READ, Scope.AUTHORIZATIONS_READ],
          }
        : null,
  }),
});
