/**
 * Invisible component that keeps the device's scheduled reminders in step with the bills, using
 * the saved copy of the data, so it works offline. It re-plans whenever bills or payments change
 * (including changes made offline) and whenever the app returns to the foreground, so reminders
 * roll forward without opening the Bills tab.
 * @module features/bills/components/reminder-sync
 */
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { configureNotifications, syncReminders } from '@/lib/notifications';
import { useBills } from '../hooks/use-bills';
import { planReminders } from '../logic/reminders';

/** Mount once, inside the logged-in part of the app. Renders nothing. */
export function ReminderSync() {
  const { bills, payments, loaded } = useBills();
  const [tick, setTick] = useState(0);

  useEffect(() => {
    void configureNotifications().catch(() => undefined);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') setTick((t) => t + 1);
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    // Until real data (saved copy or server) is available, leave scheduled reminders alone:
    // planning from nothing would cancel them all.
    if (!loaded) return;
    void syncReminders(planReminders(bills, payments, new Date())).catch(() => undefined);
  }, [bills, payments, loaded, tick]);

  return null;
}
