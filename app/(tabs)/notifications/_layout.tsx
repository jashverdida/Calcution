import { Stack } from 'expo-router';
import { useT } from '@/lib/i18n';
import { stackScreenOptions } from '@/theme';

/** Notifications stack (one screen, for the same header as the other tabs). */
export default function NotificationsLayout() {
  const t = useT();
  return (
    <Stack screenOptions={stackScreenOptions}>
      <Stack.Screen name="index" options={{ title: t('Notifications') }} />
    </Stack>
  );
}
