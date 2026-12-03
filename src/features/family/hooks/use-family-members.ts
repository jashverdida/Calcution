/**
 * Hook that loads the members of the caller's family (works offline from the saved copy).
 * @module features/family/hooks/use-family-members
 */
import { useOfflineResource } from '@/lib/offline';
import { fetchMembers } from '../api/family-api';
import type { Profile } from '../types';

const NONE: Profile[] = [];
const TABLES = ['profiles'] as const;

/**
 * Loads all members of the current family.
 *
 * @returns `members`, a `loading` flag, an `error` message and `reload()`.
 */
export function useFamilyMembers() {
  const { data, loading, error, reload } = useOfflineResource({
    key: 'members',
    tables: TABLES,
    fetcher: fetchMembers,
    initial: NONE,
  });
  return { members: data, loading, error, reload };
}
