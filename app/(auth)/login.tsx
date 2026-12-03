import { useState } from 'react';
import { Alert, ScrollView } from 'react-native';
import { Link, Redirect } from 'expo-router';
import { signIn, useSession, validateCredentials } from '@/features/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

/** Email + password login. */
export default function LoginScreen() {
  const { session } = useSession();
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
        autoComplete="password"
      />
      <Button title="Log in" onPress={submit} loading={busy} />
      <Link href="/signup">No account? Sign up</Link>
    </ScrollView>
  );
}
