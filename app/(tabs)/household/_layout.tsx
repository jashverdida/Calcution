import { Stack } from 'expo-router';

/** Household stack: list, add entry, edit entry. */
export default function HouseholdLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'Household' }} />
      <Stack.Screen name="new" options={{ title: 'Add entry' }} />
      <Stack.Screen name="[id]" options={{ title: 'Entry' }} />
    </Stack>
  );
}
