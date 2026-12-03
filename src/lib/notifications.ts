/**
 * Local (on-device) notification scheduling. Scheduled notifications fire even when the phone is
 * offline. This module knows nothing about bills: features pass in plain {@link ReminderSpec}s.
 * Requires a development build to test on a real device (Expo Go does not support this fully).
 * @module lib/notifications
 */
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

/** Android notification channel used for bill reminders. */
export const REMINDER_CHANNEL_ID = 'bills';

/** One notification to schedule at a specific time. */
export interface ReminderSpec {
  /** Stable identifier; scheduling the same id twice replaces the earlier one. */
  id: string;
  fireAt: Date;
  title: string;
  body: string;
  data?: Record<string, unknown>;
}

/**
 * One-time setup: show notifications while the app is open and create the Android channel.
 * Call once at app start (safe to call again).
 */
export async function configureNotifications(): Promise<void> {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
      name: 'Bill reminders',
      importance: AndroidImportance.HIGH,
    });
  }
}

/** Whether the user has already allowed notifications (never prompts). */
export async function hasNotificationPermission(): Promise<boolean> {
  const { granted } = await Notifications.getPermissionsAsync();
  return granted;
}

/**
 * Asks for notification permission if needed.
 *
 * @returns `true` if notifications are allowed (already or just now).
 */
export async function ensureNotificationPermission(): Promise<boolean> {
  if (await hasNotificationPermission()) return true;
  const { granted } = await Notifications.requestPermissionsAsync();
  return granted;
}

/**
 * Makes the device's scheduled notifications match `specs` exactly: cancels everything this app
 * scheduled, then schedules each spec. Idempotent, so it is safe to run on every app start and
 * after every change. Does nothing (and returns `false`) if permission was not granted.
 *
 * @param specs - The complete desired set of reminders (past ones are skipped).
 * @returns `true` if notifications were scheduled.
 */
export async function syncReminders(specs: readonly ReminderSpec[]): Promise<boolean> {
  if (!(await hasNotificationPermission())) return false;
  await Notifications.cancelAllScheduledNotificationsAsync();
  const now = Date.now();
  for (const spec of specs) {
    if (spec.fireAt.getTime() <= now) continue;
    await Notifications.scheduleNotificationAsync({
      identifier: spec.id,
      content: { title: spec.title, body: spec.body, data: spec.data },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: spec.fireAt,
        channelId: REMINDER_CHANNEL_ID,
      },
    });
  }
  return true;
}

/**
 * Schedules a notification a few seconds from now, to check that notifications work on this device.
 *
 * @param seconds - Delay before it appears (default 5).
 * @returns `false` if permission was denied.
 */
export async function sendTestNotification(seconds = 5): Promise<boolean> {
  if (!(await ensureNotificationPermission())) return false;
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Family Ledger', body: 'Reminders are working.' },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds,
      channelId: REMINDER_CHANNEL_ID,
    },
  });
  return true;
}
