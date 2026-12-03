/**
 * Store privacy rules, mirroring the RLS policies in `0007_store_rls.sql`.
 * By default only the `store_owner` role can see or change store data. When the family turns on
 * "share Store data", every member can read it, still read-only.
 * @module features/store/logic/access
 */
import type { Role } from '@/features/family';

/** What the current user may do in the Store. */
export interface StoreAccess {
  canRead: boolean;
  canWrite: boolean;
}

/**
 * Works out the user's Store access.
 *
 * @param role - The user's role in the family.
 * @param sharedWithFamily - The family's `storeSharedWithFamily` setting.
 * @example storeAccess('member', true) // { canRead: true, canWrite: false }
 * @example storeAccess('admin', false) // { canRead: false, canWrite: false }
 */
export function storeAccess(role: Role, sharedWithFamily: boolean): StoreAccess {
  const owner = role === 'store_owner';
  return { canRead: owner || sharedWithFamily, canWrite: owner };
}
