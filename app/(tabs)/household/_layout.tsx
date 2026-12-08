import { Stack } from 'expo-router';
import { stackScreenOptions } from '@/theme';

/** Household stack: list, add entry, edit entry. */
export default function HouseholdLayout() {
  return (
    <Stack screenOptions={stackScreenOptions}>
      <Stack.Screen name="index" options={{ title: 'Household' }} />
      <Stack.Screen name="new" options={{ title: 'Add entry' }} />
      <Stack.Screen name="[id]" options={{ title: 'Entry' }} />
    </Stack>
  );
}
