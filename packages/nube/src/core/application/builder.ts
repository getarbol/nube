/**
 * The fluent builder. `nube()` starts an application, `.derive()` and `.use()` prepare each call,
 * route and tool declarations bind to that base, `.mount()` composes their resource modules, and
 * `.build()` checks the result.
 */
import type { TSchema } from 'typebox';

import type { Failure } from '../errors/errors';
import { ok } from '../errors/result';
import type { Result } from '../errors/result';
import { withTaskOperations } from '../execution/tasks';
import type { WithTaskOperations } from '../execution/tasks';
import { refuse } from '../internal/checks';
import { defineApp } from './define-app';
import { composeOperations, ownName } from './manifest';
import type {
  AppManifest,
  Invocation,
  OperationDefinition,
  OperationHandler,
  OperationShape,
  OperationMiddleware,
  Exposure,
  Intersection,
} from './manifest';

/**
 * What `nube()` takes: the application without its operations, context and middleware, which the builder
 * adds.
 */
export type ApplicationConfiguration<E> = Omit<
  AppManifest<E, Invocation<E>, Record<never, never>>,
  'context' | 'operations' | 'middleware'
>;
/** What `.mount()` reads of a module: a builder of an application with the same bindings. */
interface ResourceModule<E> {
  /** What the builder has collected so far. */
  readonly definition: {
    /** What its operations receive, which stays its own when another application mounts it. */
    readonly context: (invocation: Invocation<E>) => unknown;
    /** Its operations by name, which must not repeat one of the application that mounts it. */
    readonly operations: Record<string, OperationShape>;
  };
}
/** The operations a builder declares. */
type OperationsOf<B> = B extends { readonly definition: { readonly operations: infer O } } ? O : never;
/** The operations of every module mounted together. */
type MountedOperations<M extends readonly unknown[]> = Intersection<OperationsOf<M[number]>>;
/**
 * Refuses, in the type, a module that declares an operation the builder already has: `.mount()` would throw
 * on it. The property names the operations the two declare.
 */
type DistinctOperations<Ops, M> = {
  readonly [I in keyof M]: [Extract<keyof OperationsOf<M[I]>, keyof Ops>] extends [never]
    ? unknown
    : { readonly 'Operations declared twice': Extract<keyof OperationsOf<M[I]>, keyof Ops> };
};
/** Refuses a definition field no operation has, such as a misspelled one, which would otherwise do nothing. */
export type KnownOperationFields<X> = Readonly<Record<Exclude<keyof X, keyof OperationShape>, never>>;
/**
 * An application under construction, as `nube()` starts it. Every method returns a new builder and leaves
 * this one unchanged, so resource modules built from one base share its inferred context without overwriting
 * each other's operations.
 */
export class ApplicationBuilder<E, C, Ops extends Record<string, OperationShape>> {
  /**
   * The application declared so far: its configuration, context preparation, middleware and operations, which
   * `.build()` checks.
   */
  readonly definition: AppManifest<E, C, Ops>;
  private readonly root: object;
  /**
   * Wraps `definition`. A child builder inherits its parent's root so `.mount()` admits
   * only modules of the same application. Start an application with `nube()` instead.
   */
  constructor(definition: AppManifest<E, C, Ops>, parent?: object) {
    this.definition = definition;
    this.root = parent instanceof ApplicationBuilder ? parent.root : definition;
  }
  /**
   * Adds what `resolve` returns to the context of every operation declared after it. It runs after admission
   * and before the middleware; a failure it returns answers the call. Derive before declaring operations: on
   * a builder that already has one, it throws a TypeError.
   */
  derive<D extends object>(
    resolve: (context: C) => Promise<Result<D, Failure>>
  ): ApplicationBuilder<E, C & D, Ops> {
    refuse(Object.keys(this.definition.operations).length, 'Derive context before declaring operations.');
    const previous = this.definition.context;
    const derivedBuilder = new ApplicationBuilder<E, C & D, Ops>(
      {
        ...this.definition,
        context: async (invocation) => {
          const context = await previous(invocation);
          if (!context.ok) {
            return context;
          }
          const derived = await resolve(context.value);
          if (!derived.ok) {
            return derived;
          }
          return ok({ ...context.value, ...derived.value });
        },
      },
      this
    );
    return derivedBuilder;
  }
  /**
   * Wraps every operation declared after it, once the caller is admitted and the context prepared. The
   * middleware calls `next` at most once.
   */
  use(middleware: OperationMiddleware<C>): ApplicationBuilder<E, C, Ops> {
    const withMiddleware = new ApplicationBuilder<E, C, Ops>(
      {
        ...this.definition,
        middleware: [...(this.definition.middleware ?? []), middleware],
      },
      this
    );
    return withMiddleware;
  }
  /**
   * Adds the operations of resource modules built from the same application; each keeps the context and
   * middleware it was declared with. A module of another application, or two that declare one operation, throw
   * a TypeError. Mount every module in one call: a call copies what is mounted so far.
   */
  mount<const M extends readonly ResourceModule<E>[]>(
    ...modules: M & DistinctOperations<Ops, M>
  ): ApplicationBuilder<E, C, Ops & MountedOperations<M>> {
    refuse(
      !modules.every((module) => module instanceof ApplicationBuilder && module.root === this.root),
      'Resource groups must derive from the same application.'
    );
    const operations = composeOperations(
      this.definition.operations,
      ...modules.map(({ definition }) => definition.operations)
    ) as Ops & MountedOperations<M>;
    const mounted = new ApplicationBuilder<E, C, Ops & MountedOperations<M>>(
      { ...this.definition, operations },
      this
    );
    return mounted;
  }
  /**
   * Checks every rule the application must keep and returns it. A refusal is a TypeError whose message names
   * the rule; most of the rules about one operation also name that operation.
   */
  build(): AppManifest<E, C, WithTaskOperations<Ops>> {
    const { operations, namespace } = this.definition;
    const manifest: AppManifest<E, C, WithTaskOperations<Ops>> = defineApp<E, C>()({
      ...this.definition,
      operations: withTaskOperations(operations, namespace),
    });
    return manifest;
  }
}
/**
 * Starts an application: its name, scope namespace, title, version, origin, token policy and error catalog,
 * and its optional limits, rate limit, telemetry and MCP configuration. Chain `.derive()` and
 * `.use()` to prepare each call. Bind routes and tools to the same base, compose them with `.mount()`,
 * then call `.build()`.
 */
export const nube = <E>(
  configuration: ApplicationConfiguration<E>
): ApplicationBuilder<E, Invocation<E>, Record<never, never>> =>
  new ApplicationBuilder<E, Invocation<E>, Record<never, never>>({
    ...configuration,
    operations: {},
    context: (invocation) => Promise.resolve(ok(invocation)),
  });

/**
 * Declares an operation: a camelCase name no other operation uses, its definition (scope, words, effect,
 * schemas and exposure) and its handler, which receives the prepared context and the decoded input and
 * returns a Result. A name declared twice throws a TypeError, `Duplicate operation: <name>`.
 */
export const registerOperation = <
  E,
  C,
  Ops extends Record<string, OperationShape>,
  const N extends string,
  I extends TSchema,
  O extends TSchema,
  const X extends Exposure,
>(
  base: ApplicationBuilder<E, C, Ops>,
  name: N extends keyof Ops ? never : N,
  definition: OperationDefinition<I, O, X> & KnownOperationFields<X>,
  operationHandler: OperationHandler<C, I, O, X>
): ApplicationBuilder<
  E,
  C,
  Ops & Record<N, OperationDefinition<I, O, X> & { execute: typeof operationHandler }>
> => {
  const operations = composeOperations(base.definition.operations, {
    [name]: {
      ...definition,
      execute: operationHandler,
      pipeline: {
        context: (invocation: Invocation<E>) =>
          base.definition.context({ ...invocation, operation: ownName(name, definition) }),
        middleware: base.definition.middleware ?? [],
      },
    },
  }) as AppManifest<
    E,
    C,
    Ops & Record<N, OperationDefinition<I, O, X> & { execute: typeof operationHandler }>
  >['operations'];
  const extended = new ApplicationBuilder({ ...base.definition, operations }, base) as ApplicationBuilder<
    E,
    C,
    Ops & Record<N, OperationDefinition<I, O, X> & { execute: typeof operationHandler }>
  >;
  return extended;
};
