/**
 * Decides which local notifications should exist, as plain data. Pure: the scheduling itself
 * lives in `lib/notifications.ts`. Rule: one reminder `remindDaysBefore` days ahead and one on the
 * due date, at 8:00 AM Manila, only for unpaid occurrences of active bills, and only in the future.
 * Overdue bills are NOT re-notified (they show as overdue in the app).
 * @module features/bills/logic/reminders
 */
import { addDays, daysBetween, manilaDateTime, toManilaDateString } from '@/lib/dates';
import { formatPHP } from '@/lib/money';
import type { Bill, BillPayment } from '../types';
import { billOccurrences } from './occurrences';

/** Hour of day (Manila) reminders fire. */
export const REMINDER_HOUR = 8;
/** How far ahead reminders are scheduled; they roll forward each time the app opens. */
export const REMINDER_HORIZON_DAYS = 60;

/** One notification to schedule. */
export interface PlannedReminder {
  /** Stable id: `bill:<billId>:<period>:before|due`. Used to cancel/replace. */
  id: string;
  fireAt: Date;
  title: string;
  body: string;
  data: { billId: string; period: string };
}

/**
 * Builds the full reminder plan.
 *
 * @param bills - All bills (inactive ones are skipped).
 * @param payments - All payments (paid periods get no reminders).
 * @param now - Current time (injected for tests).
 * @returns Reminders sorted by fire time, none in the past or beyond the 60-day horizon.
 * @example
 * // A ₱1,500 bill due Dec 15 with remindDaysBefore 3, today Dec 1:
 * // -> 'bill:<id>:2026-12:before' at Dec 12 08:00 and 'bill:<id>:2026-12:due' at Dec 15 08:00
 */
export function planReminders(
  bills: readonly Bill[],
  payments: readonly BillPayment[],
  now: Date,
): PlannedReminder[] {
  const today = toManilaDateString(now);
  const planned: PlannedReminder[] = [];

  for (const bill of bills) {
    if (!bill.active) continue;
    for (const occ of billOccurrences(bill, payments, now, 3)) {
      if (occ.paid) continue;
      if (daysBetween(today, occ.dueDate) > REMINDER_HORIZON_DAYS) continue;
      const amount = formatPHP(occ.amountCentavos);
      const label = occ.installmentNumber
        ? `${bill.name} (${occ.installmentNumber}/${bill.totalInstallments})`
        : bill.name;
      const data = { billId: bill.id, period: occ.period };

      if (bill.remindDaysBefore > 0) {
        const days = bill.remindDaysBefore;
        planned.push({
          id: `bill:${bill.id}:${occ.period}:before`,
          fireAt: manilaDateTime(addDays(occ.dueDate, -days), REMINDER_HOUR),
          title: `${label} due in ${days} day${days === 1 ? '' : 's'}`,
          body: `${amount} is due on ${occ.dueDate}.`,
          data,
        });
      }
      planned.push({
        id: `bill:${bill.id}:${occ.period}:due`,
        fireAt: manilaDateTime(occ.dueDate, REMINDER_HOUR),
        title: `${label} is due today`,
        body: `Pay ${amount} today.`,
        data,
      });
    }
  }

  return planned
    .filter((r) => r.fireAt.getTime() > now.getTime())
    .sort((a, b) => a.fireAt.getTime() - b.fireAt.getTime());
}
