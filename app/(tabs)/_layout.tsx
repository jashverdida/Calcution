import { ActivityIndicator } from 'react-native';
import { Redirect, Tabs } from 'expo-router';
import { useSession } from '@/features/auth';
import { ReminderSync } from '@/features/bills';
import { useFamily } from '@/features/family';

/** Main tabs. Guards: must be logged in and belong to a family. */
export default function TabsLayout() {
  const { session, loading: sessionLoading } = useSession();
  const { profile, loading: familyLoading } = useFamily();

  if (sessionLoading || familyLoading) return <ActivityIndicator style={{ flex: 1 }} />;
  if (!session) return <Redirect href="/login" />;
  if (!profile) return <Redirect href="/onboarding" />;

  return (
    <>
      <ReminderSync />
      <Tabs>
        <Tabs.Screen name="index" options={{ href: null }} />
        <Tabs.Screen name="store" options={{ title: 'Store', headerShown: false }} />
        <Tabs.Screen name="household" options={{ title: 'Household', headerShown: false }} />
        <Tabs.Screen name="bills" options={{ title: 'Bills', headerShown: false }} />
        <Tabs.Screen name="settings/index" options={{ title: 'Settings' }} />
      </Tabs>
    </>
  );
}
