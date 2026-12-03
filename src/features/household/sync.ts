/**
 * Handlers that send queued household operations to the server. Register them with
 * `SyncProvider` (see `app/_layout.tsx`).
 * @module features/household/sync
 */
import { ignoreNotFound, type OpHandlers } from '@/lib/offline';
import { createEntry, deleteEntry, updateEntry } from './api/household-api';
import { HOUSEHOLD_OPS, deserializeInput, type SerializedEntryInput } from './ops';

/** Server handlers for the household operations. All are safe to run twice. */
export const householdOpHandlers: OpHandlers = {
  [HOUSEHOLD_OPS.create]: (p) =>
    createEntry({
      id: p.id as string,
      familyId: p.familyId as string,
      createdBy: p.createdBy as string,
      input: deserializeInput(p.input as SerializedEntryInput),
    }),
  [HOUSEHOLD_OPS.update]: (p) =>
    updateEntry(p.id as string, deserializeInput(p.input as SerializedEntryInput)),
  [HOUSEHOLD_OPS.delete]: (p) => ignoreNotFound(() => deleteEntry(p.id as string)),
};
