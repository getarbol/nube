/** Roles: what `defineRoles` takes, what `nube roles` says of them, and what a page may show their holders. */
import { describe, expect, expectTypeOf, it } from 'vite-plus/test';

import { defineRoles, defineScopes, t } from '../../src';
import { can } from '../../src/client';
import type { OperationShape } from '../../src/core/application/manifest';
import { describeRoles, rolesText } from '../../src/tooling/roles';

const Scope = defineScopes('notebook', { notes: ['read', 'write', 'delete', 'export'] });
const roles = defineRoles({
  viewer: [Scope.NOTES_READ],
  editor: ['viewer', Scope.NOTES_WRITE],
  admin: ['notebook:*'],
});

describe('defineRoles', () => {
  it('gives a role the scopes of those it names, each once', () => {
    expect(roles).toEqual({
      viewer: ['notebook:notes:read'],
      editor: ['notebook:notes:read', 'notebook:notes:write'],
      admin: ['notebook:*'],
    });
    expect(defineRoles({ a: [Scope.NOTES_READ], b: ['a', Scope.NOTES_READ] }).b).toEqual([Scope.NOTES_READ]);
    expectTypeOf(roles).toEqualTypeOf<Readonly<Record<'viewer' | 'editor' | 'admin', readonly string[]>>>();
  });

  it('refuses what is neither a scope nor a role', () => {
    // @ts-expect-error -- no role has this name.
    expect(() => defineRoles({ viewer: [Scope.NOTES_READ], editor: ['viewr'] })).toThrow(
      'editor lists viewr, which is neither a scope, such as Scope.NOTES_READ, nor a role declared before it.'
    );
    // @ts-expect-error -- auth.ts names no such scope.
    expect(() => defineRoles({ viewer: [Scope.NOTES_RAED] })).toThrow('viewer lists undefined');
    expect(() => defineRoles({ editor: ['viewer'], viewer: [Scope.NOTES_READ] })).toThrow(
      'declared before it'
    );
    expect(() => defineRoles({ Viewer: [Scope.NOTES_READ] })).toThrow('name "Viewer" in lowercase');
    expect(() => defineRoles({ viewer: [] })).toThrow('viewer lists the scopes it holds');
    expect(() => defineRoles({})).toThrow('name at least one role');
  });
});

describe('nube roles', () => {
  const input = t.Object({});
  const operations = {
    listNotes: { input, scope: Scope.NOTES_READ },
    updateNote: { input, scope: [Scope.NOTES_READ, Scope.NOTES_WRITE], scopeMatch: 'all' },
    deleteNote: { input, scope: Scope.NOTES_DELETE },
    getMe: { input, scope: false },
  } as unknown as Record<string, OperationShape>;
  const declared = { namespace: 'notebook', scopes: Object.values(Scope) };

  it('says what each role may call, and what nobody may', () => {
    const { viewer, editor } = roles;
    expect(rolesText(describeRoles(operations, { ...declared, roles: { viewer, editor } }))).toBe(
      [
        'viewer may call 2 of 4 operations',
        '  listNotes, getMe',
        'editor may call 3 of 4 operations',
        '  listNotes, updateNote, getMe',
        'No role may call deleteNote, which asks for notebook:notes:delete.',
        'No operation asks for notebook:notes:export.',
      ].join('\n')
    );
  });

  it('reads a wildcard as every scope under it', () => {
    const described = describeRoles(operations, { ...declared, roles });
    expect(described.roles.at(-1)?.operations).toHaveLength(4);
    expect(described.unreachable).toEqual([]);
  });

  it('says how to declare roles when there are none', () => {
    const described = describeRoles(operations, { ...declared, roles: {} });
    expect(described.unreachable).toEqual([]);
    expect(rolesText(described)).toContain('auth.ts exports no roles');
  });
});

describe('can', () => {
  it('reads the scopes a method asks for as the API does', () => {
    const update = { permissions: [Scope.NOTES_READ, Scope.NOTES_WRITE], scopeMatch: 'all' } as const;
    expect(can(roles.viewer, update)).toBe(false);
    expect(can(roles.editor, update)).toBe(true);
    expect(can(roles.admin, update)).toBe(true);
    expect(can(roles.viewer, { ...update, scopeMatch: 'any' })).toBe(true);
    expect(can([], update)).toBe(false);
  });

  it('admits everybody to a method that asks for no scope', () => {
    expect(can([], { permissions: [], scopeMatch: 'any' })).toBe(true);
  });
});
