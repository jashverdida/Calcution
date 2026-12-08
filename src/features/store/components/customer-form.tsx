/**
 * Form to add a customer who buys on credit.
 * @module features/store/components/customer-form
 */
import { useState } from 'react';
import { ScrollView, Text } from 'react-native';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { validateCustomerName } from '../logic/validate-store';
import { colors } from '@/theme';

/** Props for {@link CustomerForm}. */
export interface CustomerFormProps {
  /** Called with the validated name and optional note. May throw; the form shows the message. */
  onSubmit: (name: string, note: string | null) => Promise<void>;
}

/** Name and optional note. */
export function CustomerForm({ onSubmit }: CustomerFormProps) {
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    const result = validateCustomerName(name);
    setError(result.error);
    setSubmitError(null);
    if (result.error !== undefined) return;
    setBusy(true);
    try {
      await onSubmit(result.name, note.trim() || null);
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : 'Could not save');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, gap: 12 }}
      keyboardShouldPersistTaps="handled"
    >
      <Input label="Customer name" value={name} onChangeText={setName} error={error} />
      <Input label="Note (optional)" value={note} onChangeText={setNote} />
      {submitError ? <Text style={{ color: colors.danger }}>{submitError}</Text> : null}
      <Button title="Save customer" onPress={submit} loading={busy} />
    </ScrollView>
  );
}
