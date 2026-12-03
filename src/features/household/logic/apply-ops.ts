/**
 * Lays queued (not yet synced) changes on top of the server's entries so the screen shows what the
 * user just did. Pure. Applying an operation that the server data already reflects is harmless.
 *
 * Also understands the Bills operations `bills.pay` and `bills.unpay`, because marking a bill paid
 * creates a household expense. Their payload contract: `bills.pay` has
 * `{ entryId, paymentId, familyId, userId, amountCentavos, billName, period, paidAt }` and
 * `bills.unpay` has `{ entryId }`.
 * @module features/household/logic/apply-ops
 */
import type { Op } from '@/lib/offline';
import { HOUSEHOLD_OPS, deserializeInput, type SerializedEntryInput } from '../ops';
import type { HouseholdEntry } from '../types';
import { sortNewestFirst } from './filters';

/**
 * @param entries - Entries as last loaded from the server (or cache).
 * @param ops - Waiting and just-sent operations, oldest first.
 * @returns Entries with the operations applied, newest first.
 */
export function applyHouseholdOps(
  entries: readonly HouseholdEntry[],
  ops: readonly Op[],
): HouseholdEntry[] {
  let result = [...entries];
  for (const op of ops) {
    const p = op.payload;
    switch (op.type) {
      case HOUSEHOLD_OPS.create: {
        const id = p.id as string;
        if (result.some((e) => e.id === id)) break;
        const input = deserializeInput(p.input as SerializedEntryInput);
        result.push({
          id,
          familyId: p.familyId as string,
          type: input.type,
          amountCentavos: input.amountCentavos,
          category: input.category,
          note: input.note,
          createdBy: p.createdBy as string,
          occurredAt: input.occurredAt.toISOString(),
          sourceBillPaymentId: null,
        });
        break;
      }
      case HOUSEHOLD_OPS.update: {
        const input = deserializeInput(p.input as SerializedEntryInput);
        result = result.map((e) =>
          e.id === p.id
            ? {
                ...e,
                type: input.type,
                amountCentavos: input.amountCentavos,
                category: input.category,
                note: input.note,
                occurredAt: input.occurredAt.toISOString(),
              }
            : e,
        );
        break;
      }
      case HOUSEHOLD_OPS.delete:
        result = result.filter((e) => e.id !== p.id);
        break;
      case 'bills.pay': {
        const id = p.entryId as string;
        if (result.some((e) => e.id === id)) break;
        result.push({
          id,
          familyId: p.familyId as string,
          type: 'expense',
          amountCentavos: p.amountCentavos as number,
          category: 'Bills',
          note: `${p.billName as string} · ${p.period as string}`,
          createdBy: p.userId as string,
          occurredAt: p.paidAt as string,
          sourceBillPaymentId: p.paymentId as string,
        });
        break;
      }
      case 'bills.unpay':
        result = result.filter((e) => e.id !== p.entryId);
        break;
    }
  }
  return sortNewestFirst(result);
}
