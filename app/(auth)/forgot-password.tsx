import { useState } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import {
  AuthScreen,
  requestPasswordReset,
  resetPassword,
  validateCredentials,
  validateReset,
} from '@/features/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const message = (e: unknown) => (e instanceof Error ? e.message : 'Try again');

/** Two steps: email a code, then type it with a new password. Success logs the user in. */
export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; code?: string; password?: string }>({});
  const [busy, setBusy] = useState(false);

  async function send() {
    // Only the email matters here, so the password error is ignored.
    const { email: emailError } = validateCredentials({ email, password: '' }).errors;
    setErrors({ email: emailError });
    if (emailError) return;
    setBusy(true);
    try {
      await requestPasswordReset(email);
      setSent(true);
    } catch (e) {
      Alert.alert('Could not send the code', message(e));
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    const result = validateReset(code, password);
    setErrors(result.errors);
    if (!result.valid) return;
    setBusy(true);
    try {
      await resetPassword({ email, code, password });
      Alert.alert('Password changed', 'Use your new password next time.');
    } catch (e) {
      Alert.alert('Could not change the password', message(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthScreen
      title="Forgot your password?"
      subtitle={
        sent
          ? `If ${email.trim()} has an account, a code is on its way. Check spam too.`
          : 'We will email you a code to set a new one.'
      }
    >
      {sent ? (
        <>
          <Input
            label="Code from the email"
            icon="keypad-outline"
            value={code}
            onChangeText={setCode}
            error={errors.code}
            keyboardType="number-pad"
          />
          <Input
            label="New password"
            icon="lock-closed-outline"
            placeholder="At least 8 characters"
            value={password}
            onChangeText={setPassword}
            error={errors.password}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="new-password"
          />
          <Button title="Change password" onPress={save} loading={busy} />
          <Button title="Send a new code" variant="link" onPress={send} disabled={busy} />
        </>
      ) : (
        <>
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
          <Button title="Email me a code" onPress={send} loading={busy} />
        </>
      )}
      <Button title="Back to log in" variant="link" onPress={() => router.replace('/login')} />
    </AuthScreen>
  );
}
