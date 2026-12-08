import { ActivityIndicator, View, type ColorValue } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect, Tabs, useRouter } from 'expo-router';
import { BottomTabBar } from 'expo-router/js-tabs';
import { useSession } from '@/features/auth';
import { NotificationIcon, ReminderSync } from '@/features/bills';
import { ConnectionProblem, useFamily } from '@/features/family';
import { SyncBanner } from '@/lib/offline';
import { colors } from '@/theme';
import { useT } from '@/lib/i18n';

/**
 * Builds a tab icon.
 *
 * @param name - Ionicons glyph name.
 * @returns A `tabBarIcon` renderer.
 */
function tabIcon(name: keyof typeof Ionicons.glyphMap) {
  return function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    return <Ionicons name={name} size={size} color={color as string} />;
  };
}

/**
 * Main tabs. Guards: must be logged in and belong to a family. The sync banner sits
 * directly above the tab bar, clear of the phone's status bar.
 */
export default function TabsLayout() {
  const t = useT();
  const { session, loading: sessionLoading } = useSession();
  const { profile, loading: familyLoading, error } = useFamily();
  const router = useRouter();

  if (sessionLoading || familyLoading) return <ActivityIndicator style={{ flex: 1 }} />;
  if (!session) return <Redirect href="/login" />;
  if (!profile) return error ? <ConnectionProblem /> : <Redirect href="/onboarding" />;

  return (
    <>
      <ReminderSync />
      <StatusBar style="light" />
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
          options={{ title: t('Store'), headerShown: false, tabBarIcon: tabIcon('storefront') }}
        />
        <Tabs.Screen
          name="household"
          options={{ title: t('Household'), headerShown: false, tabBarIcon: tabIcon('home') }}
        />
        <Tabs.Screen
          name="bills"
          options={{ title: t('Bills'), headerShown: false, tabBarIcon: tabIcon('receipt') }}
        />
        <Tabs.Screen
          name="notifications"
          options={{
            title: t('Alerts'),
            headerShown: false,
            tabBarIcon: (props) => <NotificationIcon {...props} />,
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{ title: t('Settings'), headerShown: false, tabBarIcon: tabIcon('settings') }}
        />
      </Tabs>
    </>
  );
}
