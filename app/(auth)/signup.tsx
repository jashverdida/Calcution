import { useState } from 'react';
import { Alert, ScrollView } from 'react-native';
import { Link, Redirect, useRouter } from 'expo-router';
import { signUp, useSession, validateCredentials } from '@/features/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

/** Create an account with email + password. */
export default function SignupScreen() {
  const { session } = useSession();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [busy, setBusy] = useState(false);

  if (session) return <Redirect href="/onboarding" />;

  async function submit() {
    const result = validateCredentials({ email, password });
    setErrors(result.errors);
    if (!result.valid) return;
    setBusy(true);
    try {
      const { needsEmailConfirmation } = await signUp({ email, password });
      if (needsEmailConfirmation) {
        Alert.alert('Check your email', 'Confirm your email, then log in.');
        router.replace('/login');
      }
      // Otherwise the session is set and this screen redirects to onboarding.
    } catch (e) {
      Alert.alert('Sign up failed', e instanceof Error ? e.message : 'Try again');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Input
        label="Email"
        value={email}
        onChangeText={setEmail}
        error={errors.email}
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
      />
      <Input
        label="Password"
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        secureTextEntry
        autoComplete="new-password"
      />
      <Button title="Create account" onPress={submit} loading={busy} />
      <Link href="/login">Have an account? Log in</Link>
    </ScrollView>
  );
}
