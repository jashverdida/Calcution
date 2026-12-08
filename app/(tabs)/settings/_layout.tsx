import { Stack } from 'expo-router';
import { stackScreenOptions } from '@/theme';
import { useT } from '@/lib/i18n';

/** Settings stack: main settings and the Sync screen. */
export default function SettingsLayout() {
  const t = useT();
  return (
    <Stack screenOptions={stackScreenOptions}>
      <Stack.Screen name="index" options={{ title: t('Settings') }} />
      <Stack.Screen name="sync" options={{ title: t('Sync') }} />
    </Stack>
  );
}
