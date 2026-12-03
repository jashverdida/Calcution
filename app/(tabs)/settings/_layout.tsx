import { Stack } from 'expo-router';

/** Settings stack: main settings and the Sync screen. */
export default function SettingsLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'Settings' }} />
      <Stack.Screen name="sync" options={{ title: 'Sync' }} />
    </Stack>
  );
}
