import { defineScopes } from '@arbol-ai/nube';

/** What a caller may do here: `Scope.QUOTES_READ`. */
export const Scope = defineScopes('shipping', { quotes: ['read'] });
