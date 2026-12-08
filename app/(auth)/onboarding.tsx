import { useState } from 'react';
import { Alert, Text } from 'react-native';
import { Redirect } from 'expo-router';
import { AuthScreen, signOut, useSession } from '@/features/auth';
import {
  createFamily,
  isValidInviteCode,
  joinFamily,
  normalizeInviteCode,
  useFamily,
} from '@/features/family';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { colors, fontSize } from '@/theme';

const heading = { fontSize: fontSize.md, fontWeight: '800', color: colors.text } as const;

/** First-run screen: create a new family or join one with an invite code. */
export default function OnboardingScreen() {
  const { session, loading } = useSession();
  const { refresh } = useFamily();
  const [displayName, setDisplayName] = useState('');
  const [familyName, setFamilyName] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);

  if (!loading && !session) return <Redirect href="/login" />;

  async function run(action: () => Promise<unknown>) {
    if (displayName.trim().length === 0) {
      Alert.alert('Your name is required');
      return;
    }
    setBusy(true);
    try {
      await action();
      await refresh(); // profile now exists; the (auth) layout redirects into the app
    } catch (e) {
      Alert.alert('Something went wrong', e instanceof Error ? e.message : 'Try again');
    } finally {
      setBusy(false);
    }
  }

  function create() {
    if (familyName.trim().length === 0) return Alert.alert('Family name is required');
    return run(() => createFamily(familyName, displayName));
  }

  function join() {
    const normalized = normalizeInviteCode(code);
    if (!isValidInviteCode(normalized)) {
      return Alert.alert(
        'Check the invite code',
        `Read ${normalized.length} letters/digits ("${normalized}"), but it needs exactly 8.`,
      );
    }
    return run(() => joinFamily(normalized, displayName));
  }

  return (
    <AuthScreen title="Set up your family" subtitle="Create a new one, or join with a code.">
      <Input
        label="Your name"
        icon="person-outline"
        value={displayName}
        onChangeText={setDisplayName}
      />
      <Text style={heading}>Create a family</Text>
      <Input
        label="Family name"
        icon="home-outline"
        value={familyName}
        onChangeText={setFamilyName}
      />
      <Button title="Create family" onPress={create} loading={busy} />
      <Text style={heading}>Or join one</Text>
      <Input
        label="Invite code"
        icon="key-outline"
        value={code}
        onChangeText={setCode}
        autoCapitalize="characters"
      />
      <Button title="Join family" onPress={join} loading={busy} variant="secondary" />
      <Button title="Log out" onPress={() => void signOut()} variant="link" />
    </AuthScreen>
  );
}
