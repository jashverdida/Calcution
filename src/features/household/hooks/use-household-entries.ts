/**
 * Hook that loads the family's household entries and exposes create/update/delete actions.
 * @module features/household/hooks/use-household-entries
 */
import { useCallback, useEffect, useState } from 'react';
import { useFamily } from '@/features/family';
import { newId } from '@/lib/ids';
import { createEntry, deleteEntry, listEntries, updateEntry } from '../api/household-api';
import type { EntryInput, HouseholdEntry } from '../types';

/**
 * Loads entries on mount and after every change made through it.
 *
 * @returns `entries` (newest first), `loading`, `error`, `reload()`, and the mutations
 * `add(input)`, `edit(id, input)` and `remove(id)`. Mutations throw on failure so screens can
 * show the message; the list is reloaded on success.
 */
export function useHouseholdEntries() {
  const { profile } = useFamily();
  const [entries, setEntries] = useState<HouseholdEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setEntries(await listEntries());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load entries');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Fetch-on-mount: state is set only after the awaited request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reload();
  }, [reload]);

  const add = useCallback(
    async (input: EntryInput) => {
      if (!profile) throw new Error('Not signed in to a family');
      await createEntry({ id: newId(), familyId: profile.familyId, createdBy: profile.id, input });
      await reload();
    },
    [profile, reload],
  );

  const edit = useCallback(
    async (id: string, input: EntryInput) => {
      await updateEntry(id, input);
      await reload();
    },
    [reload],
  );

  const remove = useCallback(
    async (id: string) => {
      await deleteEntry(id);
      await reload();
    },
    [reload],
  );

  return { entries, loading, error, reload, add, edit, remove };
}
