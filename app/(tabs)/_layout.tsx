import { ActivityIndicator, View } from 'react-native';
import { Redirect, Tabs, useRouter } from 'expo-router';
import { useSession } from '@/features/auth';
import { ReminderSync } from '@/features/bills';
import { ConnectionProblem, useFamily } from '@/features/family';
import { SyncBanner } from '@/lib/offline';

/** Main tabs. Guards: must be logged in and belong to a family. */
export default function TabsLayout() {
  const { session, loading: sessionLoading } = useSession();
  const { profile, loading: familyLoading, error } = useFamily();
  const router = useRouter();

  if (sessionLoading || familyLoading) return <ActivityIndicator style={{ flex: 1 }} />;
  if (!session) return <Redirect href="/login" />;
  if (!profile) return error ? <ConnectionProblem /> : <Redirect href="/onboarding" />;

  return (
    <View style={{ flex: 1 }}>
      <ReminderSync />
      <SyncBanner onPress={() => router.navigate('/settings/sync')} />
      <Tabs>
        <Tabs.Screen name="index" options={{ href: null }} />
        <Tabs.Screen name="store" options={{ title: 'Store', headerShown: false }} />
        <Tabs.Screen name="household" options={{ title: 'Household', headerShown: false }} />
        <Tabs.Screen name="bills" options={{ title: 'Bills', headerShown: false }} />
        <Tabs.Screen name="settings" options={{ title: 'Settings', headerShown: false }} />
      </Tabs>
    </View>
  );
}
