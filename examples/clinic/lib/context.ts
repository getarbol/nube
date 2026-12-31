import type { BackgroundContext, OperationErrors } from '@arbol-ai/nube';

/**
 * What a function of `lib/` takes from the route that calls it: who asks, the bindings and the errors it may
 * throw. A route that calls one without declaring its errors does not compile.
 */
export interface Context<Code extends string = never> {
  readonly auth: { readonly organizationId: string };
  readonly env: Env;
  readonly errors: OperationErrors<Code>;
  readonly background?: BackgroundContext | undefined;
}
