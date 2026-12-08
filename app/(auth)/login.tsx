import { useState } from 'react';
import { Alert } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { AuthScreen, signIn, useSession, validateCredentials } from '@/features/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

/** Email + password login. */
export default function LoginScreen() {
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
      await signIn({ email, password });
    } catch (e) {
      Alert.alert('Login failed', e instanceof Error ? e.message : 'Try again');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthScreen title="Welcome back" subtitle="Log in to your family's ledger.">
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
        placeholder="Your password"
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="password"
        onSubmitEditing={submit}
      />
      <Button
        title="Forgot password?"
        variant="link"
        onPress={() => router.push('/forgot-password')}
      />
      <Button title="Log in" onPress={submit} loading={busy} />
      <Button
        title="New here? Create an account"
        variant="link"
        onPress={() => router.push('/signup')}
      />
    </AuthScreen>
  );
}
