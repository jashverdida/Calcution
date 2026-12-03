/**
 * Offline operations for the household ledger: how a change is described in the outbox.
 * @module features/household/ops
 */
import type { NewOp } from '@/lib/offline';
import { formatPHP } from '@/lib/money';
import type { EntryInput, EntryType } from './types';

/** Operation type keys (also the handler keys). */
export const HOUSEHOLD_OPS = {
  create: 'household.create',
  update: 'household.update',
  delete: 'household.delete',
} as const;

/** {@link EntryInput} with the date as an ISO string, so it can be saved on the phone as JSON. */
export interface SerializedEntryInput {
  type: EntryType;
  amountCentavos: number;
  category: string;
  note: string | null;
  occurredAt: string;
}

/** Converts an entry input to its JSON-safe form. */
export function serializeInput(input: EntryInput): SerializedEntryInput {
  return { ...input, occurredAt: input.occurredAt.toISOString() };
}

/** Converts the JSON-safe form back to an {@link EntryInput}. */
export function deserializeInput(input: SerializedEntryInput): EntryInput {
  return { ...input, occurredAt: new Date(input.occurredAt) };
}

const entity = (id: string) => ({ type: 'household_entry', id });

function describe(input: EntryInput): string {
  return `${formatPHP(input.amountCentavos)} ${input.type} (${input.category})`;
}

/** Operation: add an entry. */
export function createEntryOp(params: {
  id: string;
  familyId: string;
  createdBy: string;
  input: EntryInput;
}): NewOp {
  return {
    type: HOUSEHOLD_OPS.create,
    entity: entity(params.id),
    action: 'create',
    refs: [],
    payload: {
      id: params.id,
      familyId: params.familyId,
      createdBy: params.createdBy,
      input: serializeInput(params.input),
    },
    label: `Add ${describe(params.input)}`,
  };
}

/** Operation: replace an entry's editable fields. */
export function updateEntryOp(id: string, input: EntryInput): NewOp {
  return {
    type: HOUSEHOLD_OPS.update,
    entity: entity(id),
    action: 'update',
    refs: [],
    payload: { id, input: serializeInput(input) },
    label: `Edit ${describe(input)}`,
  };
}

/** Operation: delete an entry. */
export function deleteEntryOp(id: string, summary: string): NewOp {
  return {
    type: HOUSEHOLD_OPS.delete,
    entity: entity(id),
    action: 'delete',
    refs: [],
    payload: { id },
    label: `Delete ${summary}`,
  };
}
