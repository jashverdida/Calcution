import { ActivityIndicator, Text, View } from 'react-native';
import { Redirect, Tabs, useRouter } from 'expo-router';
import { BottomTabBar } from 'expo-router/js-tabs';
import { useSession } from '@/features/auth';
import { ReminderSync } from '@/features/bills';
import { ConnectionProblem, useFamily } from '@/features/family';
import { SyncBanner } from '@/lib/offline';
import { colors } from '@/theme';

/**
 * Builds a tab icon from an emoji, so no icon library is needed until the UI phase.
 *
 * @param emoji - Character to show above the tab label.
 * @returns A `tabBarIcon` renderer.
 */
function emojiIcon(emoji: string) {
  return function TabIcon({ size }: { size: number }) {
    return <Text style={{ fontSize: size * 0.8 }}>{emoji}</Text>;
  };
}

/**
 * Main tabs. Guards: must be logged in and belong to a family. The sync banner sits
 * directly above the tab bar, clear of the phone's status bar.
 */
export default function TabsLayout() {
  const { session, loading: sessionLoading } = useSession();
  const { profile, loading: familyLoading, error } = useFamily();
  const router = useRouter();

  if (sessionLoading || familyLoading) return <ActivityIndicator style={{ flex: 1 }} />;
  if (!session) return <Redirect href="/login" />;
  if (!profile) return error ? <ConnectionProblem /> : <Redirect href="/onboarding" />;

  return (
    <>
      <ReminderSync />
      <Tabs
        screenOptions={{ tabBarActiveTintColor: colors.primary }}
        tabBar={(props) => (
          <View>
            <SyncBanner onPress={() => router.navigate('/settings/sync')} />
            <BottomTabBar {...props} />
          </View>
        )}
      >
        <Tabs.Screen name="index" options={{ href: null }} />
        <Tabs.Screen
          name="store"
          options={{ title: 'Store', headerShown: false, tabBarIcon: emojiIcon('🏪') }}
        />
        <Tabs.Screen
          name="household"
          options={{ title: 'Household', headerShown: false, tabBarIcon: emojiIcon('🏠') }}
        />
        <Tabs.Screen
          name="bills"
          options={{ title: 'Bills', headerShown: false, tabBarIcon: emojiIcon('🧾') }}
        />
        <Tabs.Screen
          name="settings"
          options={{ title: 'Settings', headerShown: false, tabBarIcon: emojiIcon('⚙️') }}
        />
      </Tabs>
    </>
  );
}
