import { defineAuth, defineScopes } from '@arbol-ai/nube';
import { apiKey, matchesSecret } from '@arbol-ai/nube/api-key';

/** What a caller may do here, such as `Scope.PATIENTS_READ`. */
export const Scope = defineScopes('clinic', {
  patients: ['read', 'write'],
  encounters: ['read'],
  'service-requests': ['read', 'write'],
  usage: ['read'],
});

/**
 * Admits the clinic's own key, on the API and on MCP. A key works at any address, so a branch's Preview takes
 * it too.
 */
export default defineAuth({
  apiKey: apiKey({
    prefix: 'clinic_',
    verify: async (key, env) =>
      (await matchesSecret(key, env.CLINIC_API_KEY))
        ? {
            actorKind: 'service',
            actorId: 'front-desk',
            clientId: 'front-desk',
            organizationId: 'org_example',
            scopes: Object.values(Scope),
          }
        : null,
  }),
});
