/**
 * Turns bills into concrete due dates ("occurrences") and decides their status.
 * @module features/bills/logic/occurrences
 */
import {
  addMonths,
  daysBetween,
  dueDateForPeriod,
  monthKey,
  toManilaDateString,
} from '@/lib/dates';
import type { Bill, BillOccurrence, BillPayment, BillStatus } from '../types';
import { installmentAmount, installmentNumberForPeriod, installmentPeriod } from './installments';

/** Days before the due date at which an unpaid bill counts as "due soon" in the list. */
export const DUE_SOON_DAYS = 7;

/**
 * Amount expected for a bill in a month, or `null` if the month is outside the bill's life
 * (before the start month, or beyond the last installment).
 *
 * @example billAmountForPeriod(recurringBill, '2026-12') // 150000
 */
export function billAmountForPeriod(bill: Bill, period: string): number | null {
  if (period < bill.startDate.slice(0, 7)) return null;
  if (bill.kind === 'recurring') return bill.amountCentavos;
  const number = installmentNumberForPeriod(bill, period);
  return number === null ? null : installmentAmount(bill, number);
}

/**
 * Builds the due dates of a bill relevant around `now`.
 *
 * - Installments: every installment in the plan (past unpaid ones show as overdue).
 * - Recurring: last month through `monthsAhead` months from now, never before the start month, so
 *   an old bill does not produce a long list of historic months.
 *
 * @param bill - The bill.
 * @param payments - All payments (other bills' payments are ignored).
 * @param now - Current time.
 * @param monthsAhead - How many future months to include for recurring bills (default 2).
 * @returns Occurrences sorted by due date.
 */
export function billOccurrences(
  bill: Bill,
  payments: readonly BillPayment[],
  now: Date,
  monthsAhead = 2,
): BillOccurrence[] {
  const paid = new Set(payments.filter((p) => p.billId === bill.id).map((p) => p.period));
  let periods: string[] = [];
  if (bill.kind === 'installment') {
    const count = bill.totalInstallments ?? 0;
    periods = Array.from({ length: count }, (_, i) => installmentPeriod(bill, i + 1));
  } else {
    const current = monthKey(now);
    for (let offset = -1; offset <= monthsAhead; offset += 1) {
      periods.push(addMonths(current, offset));
    }
  }
  return periods
    .map((period) => ({ period, amount: billAmountForPeriod(bill, period) }))
    .filter((p): p is { period: string; amount: number } => p.amount !== null)
    .map(({ period, amount }) => ({
      billId: bill.id,
      period,
      dueDate: dueDateForPeriod(bill.dueDay, period),
      amountCentavos: amount,
      installmentNumber:
        bill.kind === 'installment' ? installmentNumberForPeriod(bill, period) : null,
      paid: paid.has(period),
    }))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

/**
 * Status of an occurrence relative to today (Manila).
 *
 * @param occurrence - Due date and paid flag.
 * @param now - Current time.
 * @returns `paid`, `overdue` (past due, unpaid), `due_today`, `due_soon` (within 7 days) or `upcoming`.
 */
export function billStatus(
  occurrence: Pick<BillOccurrence, 'dueDate' | 'paid'>,
  now: Date,
): BillStatus {
  if (occurrence.paid) return 'paid';
  const days = daysBetween(toManilaDateString(now), occurrence.dueDate);
  if (days < 0) return 'overdue';
  if (days === 0) return 'due_today';
  return days <= DUE_SOON_DAYS ? 'due_soon' : 'upcoming';
}

/**
 * The occurrence to show for a bill in the list: the earliest unpaid one, or `null` when
 * everything in range is paid (e.g. a finished installment plan).
 *
 * @param bill - The bill.
 * @param payments - All payments.
 * @param now - Current time.
 */
export function currentOccurrence(
  bill: Bill,
  payments: readonly BillPayment[],
  now: Date,
): BillOccurrence | null {
  return billOccurrences(bill, payments, now).find((o) => !o.paid) ?? null;
}
