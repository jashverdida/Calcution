/**
 * Pure rules about who may change roles. Mirrors the checks enforced in SQL (`set_member_role`)
 * so the UI can explain problems before calling the server.
 * @module features/family/logic/role-rules
 */
import type { Role } from '../types';

/** Result of {@link validateRoleChange}. `reason` is set when `allowed` is false. */
export interface RoleChangeCheck {
  allowed: boolean;
  reason?: string;
}

/** True if this role may manage the family (roles, invite code, settings). */
export function canManageFamily(role: Role): boolean {
  return role === 'admin';
}

/**
 * Checks whether a role change is allowed.
 *
 * @param params.actorRole - Role of the person making the change.
 * @param params.targetRole - Current role of the member being changed.
 * @param params.newRole - Role they should get.
 * @param params.adminCount - How many admins the family currently has.
 * @returns `{ allowed: true }` or `{ allowed: false, reason }`.
 * @example
 * validateRoleChange({ actorRole: 'admin', targetRole: 'admin', newRole: 'member', adminCount: 1 })
 * // { allowed: false, reason: 'A family needs at least one admin' }
 */
export function validateRoleChange(params: {
  actorRole: Role;
  targetRole: Role;
  newRole: Role;
  adminCount: number;
}): RoleChangeCheck {
  const { actorRole, targetRole, newRole, adminCount } = params;
  if (!canManageFamily(actorRole)) {
    return { allowed: false, reason: 'Only an admin can change roles' };
  }
  if (targetRole === newRole) {
    return { allowed: false, reason: 'Member already has this role' };
  }
  if (targetRole === 'admin' && adminCount <= 1) {
    return { allowed: false, reason: 'A family needs at least one admin' };
  }
  return { allowed: true };
}
