/**
 * Form to add a customer who buys on credit, with what they already owe if anything.
 * @module features/store/components/customer-form
 */
import { useState } from 'react';
import { ScrollView, Text } from 'react-native';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { pesosToCentavos } from '@/lib/money';
import { validateCustomerName } from '../logic/validate-store';
import { colors } from '@/theme';

/** Props for {@link CustomerForm}. */
export interface CustomerFormProps {
  /**
   * Called with the validated name, optional note and amount already owed (0 if none). May throw;
   * the form shows the message.
   */
  onSubmit: (name: string, note: string | null, owedCentavos: number) => Promise<void>;
}

/** Name, amount owed and optional note. */
export function CustomerForm({ onSubmit }: CustomerFormProps) {
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [amountText, setAmountText] = useState('');
  const [amountError, setAmountError] = useState<string | undefined>();
  const [error, setError] = useState<string | undefined>();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    const result = validateCustomerName(name);
    setError(result.error);
    setSubmitError(null);
    const owed = amountText.trim() ? pesosToCentavos(amountText) : 0;
    setAmountError(owed === null ? 'Enter a valid amount, or leave it empty' : undefined);
    if (result.error !== undefined || owed === null) return;
    setBusy(true);
    try {
      await onSubmit(result.name, note.trim() || null, owed);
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
      <Input
        label="Amount they owe now (₱, optional)"
        value={amountText}
        onChangeText={setAmountText}
        error={amountError}
        keyboardType="decimal-pad"
      />
      <Input label="Note (optional)" value={note} onChangeText={setNote} />
      {submitError ? <Text style={{ color: colors.danger }}>{submitError}</Text> : null}
      <Button title="Save customer" onPress={submit} loading={busy} />
    </ScrollView>
  );
}
