/** Scope names and matching: the namespaced form a scope takes and which grants admit a requirement. */
import { describe, expect, expectTypeOf, it } from 'bun:test';

import {
  defineScopes,
  isNamespacedScope,
  isScopeName,
  matchesScopes,
  resolveScopeGroups,
  sharedGrants,
} from '../../src/core/identity/scopes';
import type { Mistake } from '../../src/core/internal/checks';

describe('isScopeName', () => {
  it.each(['notes:notes:read', 'laboratory:result-notes:write', 'notes:notes:read:own'])(
    'admits %s',
    (scope) => {
      expect(isScopeName(scope)).toBe(true);
    },
  );

  it.each([
    ['two segments', 'notes:read'],
    ['an uppercase letter', 'Notes:notes:read'],
    ['a wildcard', 'notes:notes:*'],
    ['an empty segment', 'notes::read'],
    ['a segment that starts with a digit', 'notes:1notes:read'],
    ['a trailing colon', 'notes:notes:read:'],
    ['a space', 'notes:notes: read'],
    ['a value that is no string', 42],
  ])('refuses %s', (_case, scope) => {
    expect(isScopeName(scope)).toBe(false);
  });
});

describe('isNamespacedScope', () => {
  it('admits only the scopes of its own namespace', () => {
    expect(isNamespacedScope('notes:notes:read', 'notes')).toBe(true);
    expect(isNamespacedScope('notebook:notes:read', 'notes')).toBe(false);
    expect(isNamespacedScope('notes:read', 'notes')).toBe(false);
  });
});

describe('matchesScopes', () => {
  const readScope = 'notes:notes:read';
  const write = 'notes:notes:write';

  it('admits any one of the required scopes by default', () => {
    expect(matchesScopes([readScope, write], [write])).toBe(true);
    expect(matchesScopes([readScope, write], ['notes:notes:delete'])).toBe(false);
  });

  it('needs every required scope with all', () => {
    expect(matchesScopes([readScope, write], [readScope, write, 'notes:notes:delete'], 'all')).toBe(true);
    expect(matchesScopes([readScope, write], [readScope], 'all')).toBe(false);
  });

  it('admits nobody for an empty requirement, whatever was granted', () => {
    expect(matchesScopes([], [readScope])).toBe(false);
    expect(matchesScopes([], [readScope], 'all')).toBe(false);
    expect(matchesScopes([], [])).toBe(false);
  });

  it('matches whole names: a longer or shorter scope grants nothing', () => {
    expect(matchesScopes([readScope], ['notes:notes:read:own'])).toBe(false);
    expect(matchesScopes(['notes:notes:read:own'], [readScope])).toBe(false);
  });

  it('fails closed for a match it does not know', () => {
    expect(matchesScopes([readScope], [readScope], 'none' as never)).toBe(false);
  });

  it.each(['notes:*', 'notes:notes:*'])('admits every scope under the wildcard %s', (grant) => {
    expect(matchesScopes([readScope, write], [grant], 'all')).toBe(true);
    expect(matchesScopes(['notes:notes:read:own'], [grant])).toBe(true);
    expect(matchesScopes(['notebook:notes:read'], [grant])).toBe(false);
  });

  it('ends a wildcard at its colon and reads one nowhere else', () => {
    expect(matchesScopes(['notes:notes-archive:read'], ['notes:notes:*'])).toBe(false);
    for (const grant of ['*', 'notes*', 'notes:notes*', 'notes:*:read', '*:notes:read', 'notes::*']) {
      expect(matchesScopes([readScope], [grant])).toBe(false);
    }
  });

  it('never takes a wildcard from what is required', () => {
    expect(matchesScopes(['notes:*'], [readScope])).toBe(false);
  });
});

describe('sharedGrants', () => {
  it('keeps the narrower grant of the two', () => {
    expect(sharedGrants(['notes:*'], ['notes:notes:read', 'laboratory:results:read'])).toEqual([
      'notes:notes:read',
    ]);
    expect(sharedGrants(['notes:notes:read'], ['notes:*'])).toEqual(['notes:notes:read']);
    expect(sharedGrants(['notes:*'], ['notes:notes:*', 'notes:*'])).toEqual(['notes:notes:*', 'notes:*']);
    expect(sharedGrants(['notes:notes:read'], ['notes:notes:write'])).toEqual([]);
  });
});

describe('resolveScopeGroups', () => {
  const groups = ['integrations:notebook'];

  it('adds what a group grants in its namespaces and keeps what was granted', () => {
    expect(resolveScopeGroups(['integrations:*'], groups)).toEqual(['integrations:*', 'notebook:*']);
    expect(resolveScopeGroups(['integrations:notebook:notes:*'], groups)).toEqual([
      'integrations:notebook:notes:*',
      'notebook:notes:*',
    ]);
  });

  it('adds nothing for another namespace of the group or without groups', () => {
    expect(resolveScopeGroups(['integrations:laboratory:*'], groups)).toEqual(['integrations:laboratory:*']);
    expect(resolveScopeGroups(['integrations:*'], [])).toEqual(['integrations:*']);
  });
});

describe('defineScopes', () => {
  const Scope = defineScopes('notebook', {
    NOTES_READ: 'notes:read',
    NOTES_WRITE: 'notes:write',
    NOTE_DRAFTS_PUBLISH: 'note-drafts:publish',
  });

  it('adds the namespace and keeps each scope as its literal type', () => {
    expect(Scope.NOTES_READ).toBe('notebook:notes:read');
    expect(Scope.NOTE_DRAFTS_PUBLISH).toBe('notebook:note-drafts:publish');
    expectTypeOf(Scope.NOTES_WRITE).toEqualTypeOf<'notebook:notes:write'>();
    expectTypeOf<(typeof Scope)[keyof typeof Scope]>().toEqualTypeOf<
      'notebook:notes:read' | 'notebook:notes:write' | 'notebook:note-drafts:publish'
    >();
    expect(Object.isFrozen(Scope)).toBe(true);
  });

  it('refuses names that are not UPPER_SNAKE_CASE', () => {
    // @ts-expect-error a scope's name is UPPER_SNAKE_CASE
    expect(() => defineScopes('notebook', { notesRead: 'notes:read' })).toThrow(/NOTES_READ/v);
    // @ts-expect-error a scope's name is UPPER_SNAKE_CASE
    expect(() => defineScopes('notebook', { Notes_Read: 'notes:read' })).toThrow(/UPPER_SNAKE_CASE/v);
  });

  it('says in the editor what to write for each entry that is wrong, and nothing of the others', () => {
    /** What `defineScopes` asks of the entries it is given. */
    type Asked<T extends Record<string, string | readonly string[]>> = Parameters<
      typeof defineScopes<'notebook', T>
    >[1];
    type Notebook = Asked<{
      tags: ['read'];
      notes: 'read';
      Files: ['read'];
      labels: ['Read'];
      Tags_Read: 'tags:read';
      TAGS_WRITE: 'Tags:Write';
    }>;
    expectTypeOf<Notebook['tags']>().toEqualTypeOf<['read']>();
    expectTypeOf<Notebook['notes']>().toExtend<
      Mistake<"List what a caller may do: notes: ['read', 'write']">
    >();
    expectTypeOf<Notebook['Files']>().toExtend<
      Mistake<'Name the resource in lowercase kebab-case, such as care-plans'>
    >();
    expectTypeOf<Notebook['labels']>().toExtend<Mistake<'Name each action in lowercase, such as read'>>();
    expectTypeOf<Notebook['Tags_Read']>().toExtend<
      Mistake<'Name the scope in UPPER_SNAKE_CASE, such as NOTES_READ'>
    >();
    expectTypeOf<Notebook['TAGS_WRITE']>().toExtend<
      Mistake<'Write the scope as <resource>:<action> in lowercase, such as notes:read'>
    >();
    // @ts-expect-error a resource lists its actions
    expect(() => defineScopes('notebook', { notes: 'read' })).toThrow(
      `defineScopes: notes is "read"; list what a caller may do, notes: ['read', 'write'].`,
    );
  });

  it('refuses scopes that are not <resource>:<action> in lowercase', () => {
    // @ts-expect-error a scope is lowercase
    expect(() => defineScopes('notebook', { NOTES_READ: 'Notes:Read' })).toThrow(/notes:read/v);
    // @ts-expect-error a scope names a resource and an action
    expect(() => defineScopes('notebook', { NOTES: 'notes' })).toThrow(/<resource>:<action>/v);
    expect(() => defineScopes('notebook', { NOTES_READ: 'notes:read:' })).toThrow(/<resource>:<action>/v);
  });

  it('refuses a bad namespace, a repeated scope and an empty list', () => {
    expect(() => defineScopes('Notebook', { NOTES_READ: 'notes:read' })).toThrow(/namespace/v);
    expect(() => defineScopes('notebook', { NOTES_READ: 'notes:read', READ_NOTES: 'notes:read' })).toThrow(
      /repeats notebook:notes:read/v,
    );
    expect(() => defineScopes('notebook', {})).toThrow(/at least one/v);
  });

  it('names one scope per action of a resource, beside names of its own', () => {
    const Notebook = defineScopes('notebook', {
      notes: ['read', 'write', 'delete'],
      'care-plans': ['read', 'approve'],
      'notes:comments': ['moderate'],
      NOTES_READ_OWN: 'notes:read:own',
    });
    expect(Notebook).toEqual({
      NOTES_READ: 'notebook:notes:read',
      NOTES_WRITE: 'notebook:notes:write',
      NOTES_DELETE: 'notebook:notes:delete',
      CARE_PLANS_READ: 'notebook:care-plans:read',
      CARE_PLANS_APPROVE: 'notebook:care-plans:approve',
      NOTES_COMMENTS_MODERATE: 'notebook:notes:comments:moderate',
      NOTES_READ_OWN: 'notebook:notes:read:own',
    });
    expectTypeOf(Notebook.CARE_PLANS_APPROVE).toEqualTypeOf<'notebook:care-plans:approve'>();
    expectTypeOf(Notebook.NOTES_COMMENTS_MODERATE).toEqualTypeOf<'notebook:notes:comments:moderate'>();
    expectTypeOf(Notebook.NOTES_READ_OWN).toEqualTypeOf<'notebook:notes:read:own'>();
    // @ts-expect-error a resource names only the actions it lists
    expect(Notebook.CARE_PLANS_DELETE).toBeUndefined();
  });

  it('keeps more than a hundred scopes typed, one literal each', () => {
    const Workspace = defineScopes('workspace', {
      members: ['read', 'invite', 'update', 'remove'],
      teams: ['read', 'create', 'update', 'delete'],
      roles: ['read', 'assign'],
      'api-keys': ['read', 'create', 'revoke'],
      'audit-logs': ['read', 'export'],
      sso: ['read', 'configure'],
      projects: ['read', 'create', 'update', 'archive', 'delete'],
      tasks: ['read', 'create', 'update', 'assign', 'complete', 'delete'],
      comments: ['read', 'create', 'update', 'delete', 'moderate'],
      documents: ['read', 'create', 'update', 'share', 'delete'],
      files: ['read', 'upload', 'download', 'delete'],
      labels: ['read', 'manage'],
      templates: ['read', 'create', 'update', 'publish', 'delete'],
      forms: ['read', 'create', 'update', 'publish'],
      'form-responses': ['read', 'export', 'delete'],
      approvals: ['read', 'request', 'approve', 'reject'],
      'time-entries': ['read', 'create', 'update', 'approve'],
      calendars: ['read', 'write'],
      patients: ['read', 'write'],
      'lab-results': ['read', 'write', 'release'],
      prescriptions: ['read', 'write', 'cancel'],
      'discharge-letters': ['read', 'sign'],
      usage: ['read'],
      webhooks: ['read', 'create', 'update', 'delete', 'test'],
      integrations: ['read', 'install', 'configure', 'uninstall'],
      automations: ['read', 'create', 'update', 'run', 'delete'],
      exports: ['read', 'create'],
      imports: ['read', 'create'],
      reports: ['read', 'create', 'schedule', 'share'],
      dashboards: ['read', 'create', 'update', 'delete'],
      analytics: ['read'],
      settings: ['read', 'update'],
      domains: ['read', 'verify', 'delete'],
      notifications: ['read', 'update'],
      TASKS_READ_OWN: 'tasks:read:own',
      TIME_ENTRIES_UPDATE_OWN: 'time-entries:update:own',
    });
    type WorkspaceScope = (typeof Workspace)[keyof typeof Workspace];
    expect(Object.keys(Workspace)).toHaveLength(113);
    expect(Workspace.FORM_RESPONSES_EXPORT).toBe('workspace:form-responses:export');
    expectTypeOf(Workspace.LAB_RESULTS_RELEASE).toEqualTypeOf<'workspace:lab-results:release'>();
    expectTypeOf<'workspace:tasks:read:own'>().toExtend<WorkspaceScope>();
    // @ts-expect-error a misspelled scope is no WorkspaceScope
    const misspelled: WorkspaceScope = 'workspace:lab-result:release';
    expect(misspelled).toBeDefined();
  });

  it('refuses a resource that is not lowercase, an empty or bad action and a name used twice', () => {
    // @ts-expect-error a resource that lists actions is lowercase
    expect(() => defineScopes('notebook', { Notes: ['read'] })).toThrow(/care-plans/v);
    expect(() => defineScopes('notebook', { notes: [] })).toThrow(/lists no action/v);
    // @ts-expect-error an action is lowercase
    expect(() => defineScopes('notebook', { notes: ['Read'] })).toThrow(/one lowercase word/v);
    expect(() => defineScopes('notebook', { notes: ['read:own'] })).toThrow(/one lowercase word/v);
    expect(() => defineScopes('notebook', { notes: ['read'], NOTES_READ: 'notes:view' })).toThrow(
      /NOTES_READ is named twice/v,
    );
  });
});
