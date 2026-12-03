/**
 * Rebuilds all local reminders from the current bills and payments.
 * @module features/bills/reminder-sync
 */
import { syncReminders } from '@/lib/notifications';
import { listBills, listPayments } from './api/bills-api';
import { planReminders } from './logic/reminders';

/**
 * Loads bills and payments, plans reminders, and replaces everything scheduled on the device.
 * Call it on app start and after any bill or payment change. Does nothing if notification
 * permission has not been granted.
 *
 * @returns `true` if notifications were scheduled.
 * @throws If the bills cannot be loaded (e.g. offline at start); existing scheduled reminders stay.
 */
export async function rescheduleAllReminders(): Promise<boolean> {
  const [bills, payments] = await Promise.all([listBills(), listPayments()]);
  return syncReminders(planReminders(bills, payments, new Date()));
}
