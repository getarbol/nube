/**
 * What whoever decides access is asked and answers, in the words of the OpenID AuthZEN Authorization API 1.0. A project
 * names its provider in `access.ts`: one of a policy service, through `/access/authzen` or `/workos`, or its own code.
 */
import type { RegisteredEnv } from '../application/handler';
import type { Principal } from '../identity/admission';
import type { Claims } from '../identity/principal';

/** A subject or a resource, as AuthZEN names both. */
export interface AccessEntity {
  /** What it is, such as `project` in `access.ts`; the caller is a `user` or a `service`. */
  readonly type: string;
  /** Its id, unique within its type: the caller's actor id, or the project's own id of the resource. */
  readonly id: string;
  /** What else a policy may decide by: the caller has its `organization_id` here. */
  readonly properties?: Readonly<Record<string, unknown>>;
}
/** One question: may this subject do this to this resource? */
export interface AccessRequest {
  /** The verified caller, `user` or `service`, with its `organization_id` among the properties. */
  readonly subject: AccessEntity;
  /** What the subject would do, by its name in `access.ts`, such as `edit`. */
  readonly action: {
    /** One of the actions the resource's type declares. */
    readonly name: string;
  };
  /** What it would do it to, by the project's own id. */
  readonly resource: AccessEntity;
}
/** Which resources of a type may this subject do this to? */
export interface AccessSearch {
  /** The verified caller, as in `AccessRequest`. */
  readonly subject: AccessEntity;
  /** What the subject would do, by its name in `access.ts`, such as `edit`. */
  readonly action: {
    /** One of the actions the resources' type declares. */
    readonly name: string;
  };
  /** Which resources are asked for. */
  readonly resource: {
    /** Their type, as `access.ts` names it. */
    readonly type: string;
    /** The resource the ones searched are in, such as their workspace. */
    readonly parent?: Pick<AccessEntity, 'type' | 'id'>;
  };
}
/** Which of these actions may this subject do to this resource? */
export interface AccessActionSearch extends Pick<AccessRequest, 'subject' | 'resource'> {
  /** Every action `access.ts` declares for the type. */
  readonly actions: readonly string[];
}
/** Who may do this to this resource? */
export interface AccessPeopleSearch extends Pick<AccessRequest, 'action' | 'resource'> {
  /** Every role `access.ts` declares for the type: those that a person may be said to have. */
  readonly roles: readonly string[];
}
/** Someone who may do what was asked, whichever way they came to. */
export interface AccessPerson<Role extends string = string> {
  /** Their id, which is `auth.userId` when they call. */
  readonly id: string;
  /** Their role on this very resource. Whoever may by another means, such as a role on what it is in, has none here. */
  readonly role?: Role;
  /** The group that was given the role, for whoever has it as one of the group. */
  readonly group?: {
    /** The id the policy service gave it, which `grant` takes. */
    readonly id: string;
    /** What the organization calls it. */
    readonly name: string;
  };
  /** What they are called, when whoever decides knows it. It is personal data, which no log is to hold. */
  readonly name?: string;
  /** Where they get their mail, when whoever decides knows it. It is personal data too. */
  readonly email?: string;
}
/** A resource as whoever decides is to hold it. */
export interface AccessPlacement extends Pick<AccessEntity, 'type' | 'id'> {
  /** What an administrator reads in the policy service's own screens. Left out, a new one has its id, and one held keeps its own. */
  readonly name?: string;
  /** What it is in: `organization`, by its id, for one directly in it. */
  readonly parent: Pick<AccessEntity, 'type' | 'id'>;
  /** The types each type of `access.ts` may be in, such as `{ project: ['workspace'] }`: none for one in the short form. */
  readonly parents: Readonly<Record<string, readonly string[]>>;
}
/** A role for a person or a group on one resource. */
export interface AccessGrant {
  /** Who is given it: a person by their user id, or a group by the id the policy service gave it. */
  readonly subject: {
    /** Whether `id` is a person's or a group's. */
    readonly type: 'user' | 'group';
    /** The user id of the verified token, or the id the policy service gave the group. */
    readonly id: string;
  };
  /** The resource it is on, by the project's own id. */
  readonly resource: Pick<AccessEntity, 'type' | 'id'>;
  /** The role, one of `roles`. */
  readonly role: string;
  /** Every role `access.ts` declares for the type. The subject is left with no other of them on the resource. */
  readonly roles: readonly string[];
}
/** What a provider may read of the request besides the question. */
export interface AccessContext<E = RegisteredEnv> {
  /** The Worker's bindings, with the policy service's key among them. */
  readonly env: E;
  /** The verified caller, with its scopes and organization. */
  readonly principal: Principal;
  /** The claims of the caller's token, as its issuer signed them; empty when admission kept none. */
  readonly claims: Claims;
  /** Aborts at the deadline: pass it to `fetch`. */
  readonly signal: AbortSignal;
}
/**
 * Who decides: a policy service, through `/workos`, `/auth0` or `/access/authzen`, or the project's own code. A
 * throw means it could not decide, which fails the call with `UPSTREAM_UNAVAILABLE` and is never a denial.
 *
 * `evaluate` is all a route's `access` needs. Each of the others is what one more verb of a handler's `access` asks. A
 * write that is repeated ends as it did the first time.
 */
export interface AccessProvider<E = RegisteredEnv> {
  /** Whether the subject may do it. Anything but `true` or `false` is no answer, and fails the call. */
  evaluate: (request: AccessRequest, context: AccessContext<E>) => boolean | Promise<boolean>;
  /** The ids a subject may act on, all of them: one that cannot answer them all throws. */
  search?: (
    request: AccessSearch,
    context: AccessContext<E>
  ) => readonly string[] | Promise<readonly string[]>;
  /** Which of `actions` the subject may do. Without it, `evaluate` is asked about each. */
  searchActions?: (
    request: AccessActionSearch,
    context: AccessContext<E>
  ) => readonly string[] | Promise<readonly string[]>;
  /** The people who may do it, all of them: one that cannot answer them all throws. */
  searchPeople?: (
    request: AccessPeopleSearch,
    context: AccessContext<E>
  ) => readonly AccessPerson[] | Promise<readonly AccessPerson[]>;
  /** Holds a resource as it is told: a new one, or one it holds already, with another parent or name. */
  register?: (resource: AccessPlacement, context: AccessContext<E>) => void | Promise<void>;
  /** Forgets a resource, all that is in it and every role on them. One it does not hold is forgotten already. */
  unregister?: (
    resource: Omit<AccessPlacement, 'name' | 'parent'>,
    context: AccessContext<E>
  ) => void | Promise<void>;
  /** Leaves the subject with `role` and no other of `roles` on the resource; `false` when it is not of the organization. */
  grant?: (grant: AccessGrant, context: AccessContext<E>) => boolean | Promise<boolean>;
  /** Leaves the subject with none of `roles` on the resource itself. */
  revoke?: (grant: Omit<AccessGrant, 'role'>, context: AccessContext<E>) => void | Promise<void>;
}
