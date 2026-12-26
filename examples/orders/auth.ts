import { defineScopes } from '@arbol-ai/nube';

/** What a caller may do here: `Scope.ORDERS_READ` and `Scope.ORDERS_PLACE`. */
export const Scope = defineScopes('orders', { orders: ['read', 'place'] });
