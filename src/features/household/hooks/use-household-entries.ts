/**
 * Hook that loads the family's household entries and exposes create/update/delete actions.
 * Works offline: it shows the saved copy, and changes are queued and sent when possible.
 * @module features/household/hooks/use-household-entries
 */
import { useCallback } from 'react';
import { useFamily } from '@/features/family';
import { newId } from '@/lib/ids';
import { formatPHP } from '@/lib/money';
import { useOfflineResource, useSync } from '@/lib/offline';
import { listEntries } from '../api/household-api';
import { applyHouseholdOps } from '../logic/apply-ops';
import { createEntryOp, deleteEntryOp, updateEntryOp } from '../ops';
import type { EntryInput, HouseholdEntry } from '../types';

const NONE: HouseholdEntry[] = [];
/** Server tables that affect this list (bills create entries when marked paid). */
const TABLES = ['household_entries'] as const;

/**
 * @returns `entries` (newest first, including changes not yet synced), `loading`, `error`,
 * `stale` (showing the saved copy), `reload()`, and `add`, `edit`, `remove`. The actions return
 * as soon as the change is saved on the phone; the server is updated in the background, and any
 * rejection appears in the Sync screen.
 */
export function useHouseholdEntries() {
  const { profile } = useFamily();
  const { enqueue } = useSync();
  const { data, loading, error, stale, reload } = useOfflineResource({
    key: 'household_entries',
    tables: TABLES,
    fetcher: listEntries,
    initial: NONE,
    overlay: applyHouseholdOps,
  });

  const add = useCallback(
    async (input: EntryInput) => {
      if (!profile) throw new Error('Not signed in to a family');
      await enqueue(
        createEntryOp({ id: newId(), familyId: profile.familyId, createdBy: profile.id, input }),
      );
    },
    [profile, enqueue],
  );

  const edit = useCallback(
    async (id: string, input: EntryInput) => {
      await enqueue(updateEntryOp(id, input));
    },
    [enqueue],
  );

  const remove = useCallback(
    async (id: string) => {
      const entry = data.find((e) => e.id === id);
      const summary = entry ? `${formatPHP(entry.amountCentavos)} ${entry.type}` : 'entry';
      await enqueue(deleteEntryOp(id, summary));
    },
    [data, enqueue],
  );

  return { entries: data, loading, error, stale, reload, add, edit, remove };
}
