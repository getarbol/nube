import { defineScopes } from '@arbol-ai/nube';

/** What a caller may do here, such as `Scope.PATIENTS_READ`. */
export const Scope = defineScopes('clinic', {
  patients: ['read', 'write'],
  'service-requests': ['read', 'write'],
  usage: ['read'],
});
