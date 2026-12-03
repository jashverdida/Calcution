/**
 * Hook that loads the members of the caller's family.
 * @module features/family/hooks/use-family-members
 */
import { useCallback, useEffect, useState } from 'react';
import { fetchMembers } from '../api/family-api';
import type { Profile } from '../types';

/**
 * Loads all members of the current family.
 *
 * @returns `members`, a `loading` flag, an `error` message and `reload()`.
 */
export function useFamilyMembers() {
  const [members, setMembers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setMembers(await fetchMembers());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load members');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Fetch-on-mount: state is set only after the awaited request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reload();
  }, [reload]);

  return { members, loading, error, reload };
}
