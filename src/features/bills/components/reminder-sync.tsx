/**
 * Invisible component that rebuilds local reminders when the app starts and whenever it returns
 * to the foreground, so reminders roll forward without the user opening the Bills tab.
 * @module features/bills/components/reminder-sync
 */
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { configureNotifications } from '@/lib/notifications';
import { rescheduleAllReminders } from '../reminder-sync';

/** Mount once, inside the logged-in part of the app. Renders nothing. */
export function ReminderSync() {
  useEffect(() => {
    const run = () => {
      // Offline or signed out: keep the reminders that are already scheduled.
      void rescheduleAllReminders().catch(() => undefined);
    };
    void configureNotifications().then(run, run);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') run();
    });
    return () => sub.remove();
  }, []);
  return null;
}
