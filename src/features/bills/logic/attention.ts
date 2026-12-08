/**
 * Which bills need action now. Pure.
 * @module features/bills/logic/attention
 */
import type { Bill, BillOccurrence, BillPayment, BillStatus } from '../types';
import { billStatus, currentOccurrence } from './occurrences';

/** A bill that is overdue, due today or due soon. */
export interface Attention {
  bill: Bill;
  occurrence: BillOccurrence;
  status: BillStatus;
}

/**
 * Active bills whose earliest unpaid date is overdue, today or soon, most urgent first.
 *
 * @param bills - All bills.
 * @param payments - All payments.
 * @param now - Current time.
 */
export function billsNeedingAttention(
  bills: readonly Bill[],
  payments: readonly BillPayment[],
  now: Date,
): Attention[] {
  const result: Attention[] = [];
  for (const bill of bills) {
    const occurrence = bill.active ? currentOccurrence(bill, payments, now) : null;
    if (!occurrence) continue;
    const status = billStatus(occurrence, now);
    if (status !== 'upcoming' && status !== 'paid') result.push({ bill, occurrence, status });
  }
  return result.sort((a, b) => a.occurrence.dueDate.localeCompare(b.occurrence.dueDate));
}
