import { Stack } from 'expo-router';

/** Bills stack: list, add, mark paid, bill detail. */
export default function BillsLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'Bills' }} />
      <Stack.Screen name="new" options={{ title: 'Add bill' }} />
      <Stack.Screen name="pay" options={{ title: 'Mark paid' }} />
      <Stack.Screen name="[id]" options={{ title: 'Bill' }} />
    </Stack>
  );
}
