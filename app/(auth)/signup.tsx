import { useState } from 'react';
import { Alert } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { AuthScreen, signUp, useSession, validateCredentials } from '@/features/auth';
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
    <AuthScreen title="Create your account" subtitle="Next, you will create or join your family.">
      <Input
        label="Email"
        icon="mail-outline"
        placeholder="you@example.com"
        value={email}
        onChangeText={setEmail}
        error={errors.email}
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
      />
      <Input
        label="Password"
        icon="lock-closed-outline"
        placeholder="At least 8 characters"
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        onSubmitEditing={submit}
      />
      <Button title="Create account" onPress={submit} loading={busy} />
      <Button
        title="Have an account? Log in"
        variant="link"
        onPress={() => router.replace('/login')}
      />
    </AuthScreen>
  );
}
