import { ActivityIndicator } from 'react-native';
import { Redirect, Stack } from 'expo-router';
import { useSession } from '@/features/auth';
import { ConnectionProblem, useFamily } from '@/features/family';

/** Auth group: logged-in users who already have a family are sent to the app. */
export default function AuthLayout() {
  const { session, loading: sessionLoading } = useSession();
  const { profile, loading: familyLoading, error } = useFamily();

  if (sessionLoading || familyLoading) return <ActivityIndicator style={{ flex: 1 }} />;
  if (session && profile) return <Redirect href="/" />;
  if (session && !profile && error) return <ConnectionProblem />;
  return <Stack screenOptions={{ headerShown: false }} />;
}
