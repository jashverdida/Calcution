import { Tabs } from 'expo-router';

export default function TabsLayout() {
  return (
    <Tabs>
      <Tabs.Screen name="store/index" options={{ title: 'Store' }} />
      <Tabs.Screen name="household/index" options={{ title: 'Household' }} />
      <Tabs.Screen name="bills/index" options={{ title: 'Bills' }} />
      <Tabs.Screen name="settings/index" options={{ title: 'Settings' }} />
    </Tabs>
  );
}
