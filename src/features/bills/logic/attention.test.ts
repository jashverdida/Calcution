import type { Bill } from '../types';
import { billsNeedingAttention } from './attention';

const bill = (id: string, dueDay: number, active = true): Bill => ({
  id,
  familyId: 'f',
  name: id,
  kind: 'recurring',
  amountCentavos: 100,
  totalAmountCentavos: null,
  dueDay,
  startDate: '2026-12-01',
  totalInstallments: null,
  remindDaysBefore: 3,
  active,
});

describe('billsNeedingAttention', () => {
  it('lists overdue and near bills, most urgent first, skipping far and inactive ones', () => {
    const bills = [bill('soon', 10), bill('far', 28), bill('late', 2), bill('off', 2, false)];
    const result = billsNeedingAttention(bills, [], new Date('2026-12-08T04:00:00Z'));
    expect(result.map((r) => [r.bill.id, r.status])).toEqual([
      ['late', 'overdue'],
      ['soon', 'due_soon'],
    ]);
  });
});
