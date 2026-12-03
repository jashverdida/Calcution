/**
 * Who may change a household entry. Mirrors the RLS policy and `delete_household_entry` in SQL.
 * @module features/household/logic/permissions
 */
import type { Role } from '@/features/family';
import type { HouseholdEntry } from '../types';

/**
 * True if the user may edit or delete the entry: the member who created it, or any admin.
 *
 * @param entry - The entry (only `createdBy` matters).
 * @param userId - Current user's id.
 * @param role - Current user's role.
 */
export function canEditEntry(
  entry: Pick<HouseholdEntry, 'createdBy'>,
  userId: string,
  role: Role,
): boolean {
  return entry.createdBy === userId || role === 'admin';
}
