import {
  baseInstallmentAmount,
  installmentAmount,
  installmentNumberForPeriod,
  installmentPeriod,
  installmentProgress,
} from './installments';
import { billAmountForPeriod, billOccurrences, billStatus, currentOccurrence } from './occurrences';
import { planReminders } from './reminders';
import { parsePaymentAmount, validateBillForm } from './validate-bill';
import type { Bill, BillPayment } from '../types';

function bill(extra: Partial<Bill> = {}): Bill {
  return {
    id: 'b1',
    familyId: 'f',
    name: 'WiFi',
    kind: 'recurring',
    amountCentavos: 150000,
    totalAmountCentavos: null,
    dueDay: 15,
    startDate: '2026-01-01',
    totalInstallments: null,
    remindDaysBefore: 3,
    active: true,
    ...extra,
  };
}
function installment(extra: Partial<Bill> = {}): Bill {
  return bill({
    id: 'b2',
    name: 'Shopee',
    kind: 'installment',
    amountCentavos: 33333,
    totalAmountCentavos: 100000,
    totalInstallments: 3,
    startDate: '2026-11-20',
    dueDay: 20,
    ...extra,
  });
}
function pay(billId: string, period: string): BillPayment {
  return {
    id: `${billId}-${period}`,
    billId,
    period,
    amountCentavos: 1,
    paidAt: '2026-12-01T00:00:00Z',
    paidBy: 'u',
    householdEntryId: 'e',
  };
}
// 2026-12-01 10:00 Manila
const NOW = new Date('2026-12-01T02:00:00.000Z');

describe('installments', () => {
  it('splits with the remainder on the last installment', () => {
    const plan = installment();
    expect(baseInstallmentAmount(100000, 3)).toBe(33333);
    expect([1, 2, 3].map((n) => installmentAmount(plan, n))).toEqual([33333, 33333, 33334]);
  });
  it('sums exactly to the total for awkward splits', () => {
    for (const [total, months] of [
      [100000, 7],
      [99999, 12],
      [1, 1],
      [12345, 5],
    ]) {
      const plan = installment({ totalAmountCentavos: total, totalInstallments: months });
      const sum = Array.from({ length: months }, (_, i) => installmentAmount(plan, i + 1)).reduce(
        (a, b) => a + b,
        0,
      );
      expect(sum).toBe(total);
    }
  });
  it('rejects out-of-range installments and bad input', () => {
    expect(() => installmentAmount(installment(), 0)).toThrow();
    expect(() => installmentAmount(installment(), 4)).toThrow();
    expect(() => baseInstallmentAmount(100, 0)).toThrow();
    expect(() => baseInstallmentAmount(1.5, 2)).toThrow();
  });
  it('places installments in consecutive months across the year end', () => {
    const plan = installment({ startDate: '2026-11-20' });
    expect([1, 2, 3].map((n) => installmentPeriod(plan, n))).toEqual([
      '2026-11',
      '2026-12',
      '2027-01',
    ]);
    expect(installmentNumberForPeriod(plan, '2027-01')).toBe(3);
    expect(installmentNumberForPeriod(plan, '2027-02')).toBeNull();
    expect(installmentNumberForPeriod(plan, '2026-10')).toBeNull();
  });
  it('tracks progress up to the last installment', () => {
    const plan = installment();
    expect(installmentProgress(plan, [])).toMatchObject({
      paidCount: 0,
      remainingCentavos: 100000,
      nextNumber: 1,
    });
    const two = installmentProgress(plan, [pay('b2', '2026-11'), pay('b2', '2026-12')]);
    expect(two).toMatchObject({
      paidCount: 2,
      remainingCount: 1,
      remainingCentavos: 33334,
      nextNumber: 3,
      finished: false,
    });
    const done = installmentProgress(plan, [
      pay('b2', '2026-11'),
      pay('b2', '2026-12'),
      pay('b2', '2027-01'),
    ]);
    expect(done).toMatchObject({ finished: true, remainingCentavos: 0, nextNumber: null });
  });
});

describe('occurrences', () => {
  it('clamps a 31st due day in short months', () => {
    const b = bill({ dueDay: 31 });
    const feb = billOccurrences(b, [], new Date('2027-02-10T00:00:00Z'), 0);
    expect(feb.find((o) => o.period === '2027-02')?.dueDate).toBe('2027-02-28');
    const leap = billOccurrences(b, [], new Date('2028-02-10T00:00:00Z'), 0);
    expect(leap.find((o) => o.period === '2028-02')?.dueDate).toBe('2028-02-29');
  });
  it('does not produce months before the start month', () => {
    const b = bill({ startDate: '2026-12-10' });
    expect(billOccurrences(b, [], NOW, 2).map((o) => o.period)).toEqual([
      '2026-12',
      '2027-01',
      '2027-02',
    ]);
    expect(billAmountForPeriod(b, '2026-11')).toBeNull();
  });
  it('marks paid periods and ignores other bills payments', () => {
    const occ = billOccurrences(bill(), [pay('b1', '2026-12'), pay('other', '2027-01')], NOW, 2);
    expect(occ.find((o) => o.period === '2026-12')?.paid).toBe(true);
    expect(occ.find((o) => o.period === '2027-01')?.paid).toBe(false);
  });
  it('lists every installment with its own amount, last one absorbing the remainder', () => {
    const occ = billOccurrences(installment(), [], NOW);
    expect(occ.map((o) => [o.installmentNumber, o.amountCentavos])).toEqual([
      [1, 33333],
      [2, 33333],
      [3, 33334],
    ]);
  });
  it('currentOccurrence is the earliest unpaid, and null when all paid', () => {
    const plan = installment();
    expect(currentOccurrence(plan, [pay('b2', '2026-11')], NOW)?.installmentNumber).toBe(2);
    const all = [pay('b2', '2026-11'), pay('b2', '2026-12'), pay('b2', '2027-01')];
    expect(currentOccurrence(plan, all, NOW)).toBeNull();
  });
});

describe('billStatus', () => {
  it('classifies by distance from today (Manila)', () => {
    expect(billStatus({ dueDate: '2026-11-30', paid: false }, NOW)).toBe('overdue');
    expect(billStatus({ dueDate: '2026-12-01', paid: false }, NOW)).toBe('due_today');
    expect(billStatus({ dueDate: '2026-12-08', paid: false }, NOW)).toBe('due_soon');
    expect(billStatus({ dueDate: '2026-12-09', paid: false }, NOW)).toBe('upcoming');
    expect(billStatus({ dueDate: '2026-11-30', paid: true }, NOW)).toBe('paid');
  });
});

describe('planReminders', () => {
  it('plans a reminder N days before and one on the due date at 8:00 Manila', () => {
    const plan = planReminders([bill()], [], NOW);
    const dec = plan.filter((r) => r.id.includes(':2026-12:'));
    expect(dec.map((r) => [r.id, r.fireAt.toISOString()])).toEqual([
      ['bill:b1:2026-12:before', '2026-12-12T00:00:00.000Z'],
      ['bill:b1:2026-12:due', '2026-12-15T00:00:00.000Z'],
    ]);
    expect(dec[0].title).toBe('WiFi due in 3 days');
  });
  it('crosses month ends when reminding before a due day of 1', () => {
    const plan = planReminders([bill({ dueDay: 1, remindDaysBefore: 3 })], [], NOW);
    const jan = plan.find((r) => r.id === 'bill:b1:2027-01:before');
    expect(jan?.fireAt.toISOString()).toBe('2026-12-29T00:00:00.000Z');
  });
  it('sends only the due-date reminder when remindDaysBefore is 0', () => {
    const plan = planReminders([bill({ remindDaysBefore: 0 })], [], NOW);
    expect(plan.some((r) => r.id.endsWith(':before'))).toBe(false);
    expect(plan.some((r) => r.id.endsWith(':due'))).toBe(true);
  });
  it('skips paid periods, inactive bills, past times and overdue periods', () => {
    expect(
      planReminders([bill()], [pay('b1', '2026-12')], NOW).some((r) => r.id.includes(':2026-12:')),
    ).toBe(false);
    expect(planReminders([bill({ active: false })], [], NOW)).toEqual([]);
    const late = new Date('2026-12-14T02:00:00.000Z'); // after the "before" time, before the due time
    const ids = planReminders([bill()], [], late).map((r) => r.id);
    expect(ids).not.toContain('bill:b1:2026-12:before');
    expect(ids).toContain('bill:b1:2026-12:due');
    const overdue = new Date('2026-12-20T02:00:00.000Z');
    expect(planReminders([bill()], [], overdue).some((r) => r.id.includes(':2026-12:'))).toBe(
      false,
    );
  });
  it('labels installments and keeps within the 60 day horizon', () => {
    const plan = planReminders([installment()], [pay('b2', '2026-11')], NOW);
    expect(plan[0].title).toContain('Shopee (2/3)');
    const far = planReminders([bill({ dueDay: 15 })], [], NOW);
    expect(far.every((r) => r.fireAt.getTime() - NOW.getTime() < 63 * 86400000)).toBe(true);
  });
  it('lists reminders in time order', () => {
    const times = planReminders([bill(), installment()], [], NOW).map((r) => r.fireAt.getTime());
    expect(times).toEqual([...times].sort((a, b) => a - b));
  });
});

describe('validateBillForm', () => {
  const recurring = {
    kind: 'recurring' as const,
    name: ' WiFi ',
    amountText: '1,499.50',
    totalAmountText: '',
    installmentsText: '',
    dueDayText: '31',
    startDate: '2026-12-01',
    remindDaysText: '3',
    active: true,
  };
  it('parses a recurring bill', () => {
    expect(validateBillForm(recurring).value).toMatchObject({
      name: 'WiFi',
      amountCentavos: 149950,
      totalAmountCentavos: null,
      totalInstallments: null,
      dueDay: 31,
    });
  });
  it('derives the monthly amount for installments', () => {
    const r = validateBillForm({
      ...recurring,
      kind: 'installment',
      totalAmountText: '1000',
      installmentsText: '3',
    });
    expect(r.value).toMatchObject({
      amountCentavos: 33333,
      totalAmountCentavos: 100000,
      totalInstallments: 3,
    });
  });
  it('rejects bad fields', () => {
    const r = validateBillForm({
      ...recurring,
      name: '',
      amountText: '0',
      dueDayText: '32',
      startDate: '2026-02-30',
      remindDaysText: '31',
    });
    expect(Object.keys(r.errors).sort()).toEqual([
      'amount',
      'dueDay',
      'name',
      'remindDays',
      'startDate',
    ]);
    expect(validateBillForm({ ...recurring, dueDayText: '0' }).errors.dueDay).toBeDefined();
    expect(
      validateBillForm({
        ...recurring,
        kind: 'installment',
        totalAmountText: '10',
        installmentsText: '0',
      }).errors.installments,
    ).toBeDefined();
    expect(
      validateBillForm({
        ...recurring,
        kind: 'installment',
        totalAmountText: '10',
        installmentsText: '61',
      }).errors.installments,
    ).toBeDefined();
    expect(
      validateBillForm({
        ...recurring,
        kind: 'installment',
        totalAmountText: '0.02',
        installmentsText: '3',
      }).errors.totalAmount,
    ).toBeDefined();
  });
});

describe('parsePaymentAmount', () => {
  it('accepts positive amounts only', () => {
    expect(parsePaymentAmount('150.5')).toBe(15050);
    expect(parsePaymentAmount('0')).toBeNull();
    expect(parsePaymentAmount('abc')).toBeNull();
  });
});
