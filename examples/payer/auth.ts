import { defineScopes } from '@arbol-ai/nube';

/** What a caller may do here: `Scope.AFFILIATIONS_READ` and `Scope.AUTHORIZATIONS_READ`. */
export const Scope = defineScopes('payer', { affiliations: ['read'], authorizations: ['read'] });
