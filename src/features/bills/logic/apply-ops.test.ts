import type { Op } from '@/lib/offline';
import { createBillOp, deleteBillOp, payBillOp, unpayBillOp, updateBillOp } from '../ops';
import type { Bill, BillInput } from '../types';
import { applyBillOps } from './apply-ops';

let n = 0;
function queued(op: ReturnType<typeof createBillOp>): Op {
  n += 1;
  return { ...op, id: `op${n}`, createdAt: '', attempts: 0, status: 'pending', error: null };
}

const input = (extra: Partial<BillInput> = {}): BillInput => ({
  kind: 'recurring',
  name: 'WiFi',
  amountCentavos: 150000,
  totalAmountCentavos: null,
  dueDay: 15,
  startDate: '2026-01-01',
  totalInstallments: null,
  remindDaysBefore: 3,
  active: true,
  ...extra,
});
const server: Bill = { id: 'b1', familyId: 'f', ...input({ name: 'Electricity' }) };
const pay = (period = '2026-12') =>
  queued(
    payBillOp({
      billId: 'b1',
      billName: 'Electricity',
      period,
      amountCentavos: 99900,
      paymentId: 'p1',
      entryId: 'e1',
      paidAt: '2026-12-03T05:00:00.000Z',
      familyId: 'f',
      userId: 'u1',
    }),
  );

describe('applyBillOps', () => {
  const base = { bills: [server], payments: [] };

  it('shows a new bill, edits and deletes before they sync', () => {
    expect(
      applyBillOps(base, [
        queued(createBillOp({ id: 'b2', familyId: 'f', input: input() })),
      ]).bills.map((b) => b.id),
    ).toEqual(['b1', 'b2']);
    expect(
      applyBillOps(base, [queued(updateBillOp('b1', input({ name: 'Power', amountCentavos: 5 })))])
        .bills[0],
    ).toMatchObject({ id: 'b1', name: 'Power', amountCentavos: 5, familyId: 'f' });
    expect(applyBillOps(base, [queued(deleteBillOp('b1', 'x'))]).bills).toEqual([]);
  });
  it('keeps the kind of an existing bill when editing', () => {
    const result = applyBillOps(base, [queued(updateBillOp('b1', input({ kind: 'installment' })))]);
    expect(result.bills[0].kind).toBe('recurring');
  });
  it('marks a period paid, once, and undoes it', () => {
    const paid = applyBillOps(base, [pay(), pay()]);
    expect(paid.payments).toHaveLength(1);
    expect(paid.payments[0]).toMatchObject({
      billId: 'b1',
      period: '2026-12',
      amountCentavos: 99900,
      householdEntryId: 'e1',
    });
    const undone = applyBillOps(base, [
      pay(),
      queued(unpayBillOp({ paymentId: 'p1', entryId: 'e1', billId: 'b1', label: 'x' })),
    ]);
    expect(undone.payments).toEqual([]);
  });
  it('does not duplicate a payment the server already has', () => {
    const synced = {
      bills: [server],
      payments: [
        {
          id: 'p-server',
          billId: 'b1',
          period: '2026-12',
          amountCentavos: 1,
          paidAt: '',
          paidBy: 'u',
          householdEntryId: 'e',
        },
      ],
    };
    expect(applyBillOps(synced, [pay()]).payments).toHaveLength(1);
  });
});
