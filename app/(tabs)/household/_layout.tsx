import { Stack } from 'expo-router';
import { stackScreenOptions } from '@/theme';
import { useT } from '@/lib/i18n';

/** Household stack: list, add entry, edit entry. */
export default function HouseholdLayout() {
  const t = useT();
  return (
    <Stack screenOptions={stackScreenOptions}>
      <Stack.Screen name="index" options={{ title: t('Household') }} />
      <Stack.Screen name="new" options={{ title: t('Add entry') }} />
      <Stack.Screen name="[id]" options={{ title: t('Entry') }} />
    </Stack>
  );
}
