import { canManageFamily, validateRoleChange } from './role-rules';

describe('canManageFamily', () => {
  it('is true only for admins', () => {
    expect(canManageFamily('admin')).toBe(true);
    expect(canManageFamily('store_owner')).toBe(false);
    expect(canManageFamily('member')).toBe(false);
  });
});

describe('validateRoleChange', () => {
  const base = {
    actorRole: 'admin',
    targetRole: 'member',
    newRole: 'store_owner',
    adminCount: 1,
  } as const;

  it('lets an admin assign the store owner', () => {
    expect(validateRoleChange(base)).toEqual({ allowed: true });
  });
  it('blocks non-admins', () => {
    expect(validateRoleChange({ ...base, actorRole: 'member' }).allowed).toBe(false);
  });
  it('blocks no-op changes', () => {
    expect(validateRoleChange({ ...base, newRole: 'member' }).allowed).toBe(false);
  });
  it('blocks demoting the last admin but allows it with two', () => {
    const demote = { ...base, targetRole: 'admin', newRole: 'member' } as const;
    expect(validateRoleChange({ ...demote, adminCount: 1 }).allowed).toBe(false);
    expect(validateRoleChange({ ...demote, adminCount: 2 }).allowed).toBe(true);
  });
});
