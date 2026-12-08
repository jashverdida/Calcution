import { Stack } from 'expo-router';
import { stackScreenOptions } from '@/theme';

/** Settings stack: main settings and the Sync screen. */
export default function SettingsLayout() {
  return (
    <Stack screenOptions={stackScreenOptions}>
      <Stack.Screen name="index" options={{ title: 'Settings' }} />
      <Stack.Screen name="sync" options={{ title: 'Sync' }} />
    </Stack>
  );
}
