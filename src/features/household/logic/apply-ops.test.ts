import type { Op } from '@/lib/offline';
import { applyHouseholdOps } from './apply-ops';
import { createEntryOp, deleteEntryOp, updateEntryOp } from '../ops';
import type { EntryInput, HouseholdEntry } from '../types';

let n = 0;
/** Turns a NewOp into a queued Op the way the outbox would. */
function queued(op: ReturnType<typeof createEntryOp>): Op {
  n += 1;
  return { ...op, id: `op${n}`, createdAt: '', attempts: 0, status: 'pending', error: null };
}

const input = (extra: Partial<EntryInput> = {}): EntryInput => ({
  type: 'expense',
  amountCentavos: 15000,
  category: 'Food',
  note: null,
  occurredAt: new Date('2026-12-03T04:00:00.000Z'),
  ...extra,
});

const server: HouseholdEntry = {
  id: 'e1',
  familyId: 'f',
  type: 'add',
  amountCentavos: 100000,
  category: 'Salary',
  note: null,
  createdBy: 'u1',
  occurredAt: '2026-12-01T04:00:00.000Z',
  sourceBillPaymentId: null,
};

describe('applyHouseholdOps', () => {
  it('shows a new entry before it has synced', () => {
    const ops = [
      queued(createEntryOp({ id: 'e2', familyId: 'f', createdBy: 'u2', input: input() })),
    ];
    const result = applyHouseholdOps([server], ops);
    expect(result.map((e) => e.id)).toEqual(['e2', 'e1']); // newest first
    expect(result[0]).toMatchObject({ amountCentavos: 15000, category: 'Food', createdBy: 'u2' });
  });
  it('does not duplicate an entry the server already has', () => {
    const ops = [
      queued(createEntryOp({ id: 'e1', familyId: 'f', createdBy: 'u1', input: input() })),
    ];
    expect(applyHouseholdOps([server], ops)).toHaveLength(1);
  });
  it('applies edits and deletes', () => {
    const edited = applyHouseholdOps(
      [server],
      [queued(updateEntryOp('e1', input({ amountCentavos: 5, category: 'Bonus' })))],
    );
    expect(edited[0]).toMatchObject({ amountCentavos: 5, category: 'Bonus', createdBy: 'u1' });
    expect(applyHouseholdOps([server], [queued(deleteEntryOp('e1', 'x'))])).toEqual([]);
  });
  it('is idempotent when the same operations are applied again to fresh server data', () => {
    const ops = [queued(updateEntryOp('e1', input({ amountCentavos: 5 })))];
    const once = applyHouseholdOps([server], ops);
    expect(applyHouseholdOps(once, ops)).toEqual(once);
  });
  it('shows an expense created by marking a bill paid, and removes it on undo', () => {
    const pay = {
      id: 'x',
      type: 'bills.pay',
      entity: { type: 'bill_payment', id: 'p1' },
      action: 'create' as const,
      refs: ['b1'],
      label: '',
      createdAt: '',
      attempts: 0,
      status: 'pending' as const,
      error: null,
      payload: {
        entryId: 'e9',
        paymentId: 'p1',
        familyId: 'f',
        userId: 'u1',
        amountCentavos: 150000,
        billName: 'WiFi',
        period: '2026-12',
        paidAt: '2026-12-03T05:00:00.000Z',
      },
    };
    const withBill = applyHouseholdOps([server], [pay]);
    expect(withBill.find((e) => e.id === 'e9')).toMatchObject({
      type: 'expense',
      category: 'Bills',
      note: 'WiFi · 2026-12',
      sourceBillPaymentId: 'p1',
    });
    const unpay = {
      ...pay,
      id: 'y',
      type: 'bills.unpay',
      action: 'delete' as const,
      payload: { entryId: 'e9' },
    };
    expect(applyHouseholdOps([server], [pay, unpay]).some((e) => e.id === 'e9')).toBe(false);
  });
});
