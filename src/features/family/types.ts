/**
 * Types for the family feature (family group, members, roles).
 * @module features/family/types
 */

/**
 * Member role.
 * - `admin`: manages the family, roles and invite code.
 * - `store_owner`: owns the Store module (Mama).
 * - `member`: regular family member.
 */
export type Role = 'admin' | 'store_owner' | 'member';

/** All roles, in display order. */
export const ROLES: readonly Role[] = ['admin', 'store_owner', 'member'];

/** A family group. Mirrors the `families` table. */
export interface Family {
  id: string;
  name: string;
  /** 8-character code other people use to join. */
  inviteCode: string;
  /** When true the whole family can read Store data (read-only). Default false. */
  storeSharedWithFamily: boolean;
}

/** A user's membership in a family. Mirrors the `profiles` table. */
export interface Profile {
  /** Same as the Supabase auth user id. */
  id: string;
  familyId: string;
  displayName: string;
  role: Role;
}
