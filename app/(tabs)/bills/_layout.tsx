import { Stack } from 'expo-router';
import { stackScreenOptions } from '@/theme';
import { useT } from '@/lib/i18n';

/** Keeps the list underneath when another tab opens a Bills screen. */
export const unstable_settings = { initialRouteName: 'index' };

/** Bills stack: list, add, mark paid, bill detail. */
export default function BillsLayout() {
  const t = useT();
  return (
    <Stack screenOptions={stackScreenOptions}>
      <Stack.Screen name="index" options={{ title: t('Bills') }} />
      <Stack.Screen name="new" options={{ title: t('Add bill') }} />
      <Stack.Screen name="pay" options={{ title: t('Mark paid') }} />
      <Stack.Screen name="[id]" options={{ title: t('Bill') }} />
    </Stack>
  );
}
