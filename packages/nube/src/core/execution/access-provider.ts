/**
 * What whoever decides access is asked and answers, in the words of the OpenID AuthZEN Authorization API 1.0. A project
 * names its provider in `access.ts`: one of a policy service, through `/access/authzen` or `/workos`, or its own code.
 */
import type { RegisteredEnv } from '../application/handler';
import type { Principal } from '../identity/admission';
import type { Claims } from '../identity/principal';

/** A subject or a resource, as AuthZEN names both. */
export interface AccessEntity {
  readonly type: string;
  /** Its id, unique within its type: the caller's actor id, or the project's own id of the resource. */
  readonly id: string;
  readonly properties?: Readonly<Record<string, unknown>>;
}
/** One question: may this subject do this to this resource? */
export interface AccessRequest {
  /** The verified caller, `user` or `service`, with its `organization_id` among the properties. */
  readonly subject: AccessEntity;
  readonly action: { readonly name: string };
  readonly resource: AccessEntity;
}
/** Which resources of a type may this subject do this to? */
export interface AccessSearch {
  readonly subject: AccessEntity;
  readonly action: { readonly name: string };
  readonly resource: {
    readonly type: string;
    /** The resource the ones searched are in, such as their workspace. */
    readonly parent?: Pick<AccessEntity, 'type' | 'id'>;
  };
}
/** What a provider may read of the request besides the question. */
export interface AccessContext<E = RegisteredEnv> {
  readonly env: E;
  readonly principal: Principal;
  /** The claims of the caller's token, as its issuer signed them; empty when admission kept none. */
  readonly claims: Claims;
  /** Aborts at the deadline: pass it to `fetch`. */
  readonly signal: AbortSignal;
}
/**
 * Who decides: a policy service, through `/access/authzen` or `/workos`, or the project's own code. A
 * throw means it could not decide, which fails the call with `UPSTREAM_UNAVAILABLE` and is never a denial.
 */
export interface AccessProvider<E = RegisteredEnv> {
  evaluate: (request: AccessRequest, context: AccessContext<E>) => boolean | Promise<boolean>;
  /** The ids a subject may act on, all of them: one that cannot answer them all throws. */
  search?: (
    request: AccessSearch,
    context: AccessContext<E>
  ) => readonly string[] | Promise<readonly string[]>;
}
