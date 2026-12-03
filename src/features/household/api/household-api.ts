/**
 * Supabase queries for household entries. Database rows are snake_case; the app uses camelCase.
 * @module features/household/api/household-api
 */
import { supabase } from '@/lib/supabase';
import type { EntryInput, EntryType, HouseholdEntry } from '../types';

interface EntryRow {
  id: string;
  family_id: string;
  type: EntryType;
  amount_centavos: number;
  category: string;
  note: string | null;
  created_by: string;
  occurred_at: string;
  source_bill_payment_id: string | null;
}

const COLUMNS =
  'id, family_id, type, amount_centavos, category, note, created_by, occurred_at, source_bill_payment_id';

function toEntry(row: EntryRow): HouseholdEntry {
  return {
    id: row.id,
    familyId: row.family_id,
    type: row.type,
    amountCentavos: row.amount_centavos,
    category: row.category,
    note: row.note,
    createdBy: row.created_by,
    occurredAt: row.occurred_at,
    sourceBillPaymentId: row.source_bill_payment_id,
  };
}

/**
 * Loads every non-deleted entry of the caller's family (RLS scopes it), newest first.
 *
 * @throws With the server message if the query fails.
 */
export async function listEntries(): Promise<HouseholdEntry[]> {
  const { data, error } = await supabase
    .from('household_entries')
    .select(COLUMNS)
    .order('occurred_at', { ascending: false })
    .returns<EntryRow[]>();
  if (error) throw new Error(error.message);
  return (data ?? []).map(toEntry);
}

/**
 * Creates an entry. The id is generated on the client, and retrying with the same id is harmless
 * (a duplicate is ignored), which is what makes offline replay safe.
 *
 * @param params.id - Client-generated UUID (see `newId`).
 * @param params.familyId - The caller's family.
 * @param params.createdBy - The caller's user id.
 * @param params.input - Validated entry data.
 * @throws With the server message if the insert is refused.
 */
export async function createEntry(params: {
  id: string;
  familyId: string;
  createdBy: string;
  input: EntryInput;
}): Promise<void> {
  const { id, familyId, createdBy, input } = params;
  const { error } = await supabase.from('household_entries').upsert(
    {
      id,
      family_id: familyId,
      created_by: createdBy,
      type: input.type,
      amount_centavos: input.amountCentavos,
      category: input.category,
      note: input.note,
      occurred_at: input.occurredAt.toISOString(),
    },
    { onConflict: 'id', ignoreDuplicates: true },
  );
  if (error) throw new Error(error.message);
}

/**
 * Updates an entry's editable fields. Only its creator or an admin may do this (enforced by RLS).
 *
 * @throws If nothing was updated (no permission or already deleted), or on a server error.
 */
export async function updateEntry(id: string, input: EntryInput): Promise<void> {
  const { data, error } = await supabase
    .from('household_entries')
    .update({
      type: input.type,
      amount_centavos: input.amountCentavos,
      category: input.category,
      note: input.note,
      occurred_at: input.occurredAt.toISOString(),
    })
    .eq('id', id)
    .select('id');
  if (error) throw new Error(error.message);
  if (!data || data.length === 0) throw new Error('You cannot edit this entry');
}

/** Soft-deletes an entry through the `delete_household_entry` RPC (creator or admin only). */
export async function deleteEntry(id: string): Promise<void> {
  const { error } = await supabase.rpc('delete_household_entry', { p_id: id });
  if (error) throw new Error(error.message);
}
