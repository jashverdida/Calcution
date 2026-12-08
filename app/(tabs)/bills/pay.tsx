import { useState } from 'react';
import { ScrollView, Text } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { billOccurrences, parsePaymentAmount, useBills } from '@/features/bills';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { colors } from '@/theme';

/**
 * Confirm a payment. The amount is prefilled with the planned amount but can be changed (for bills
 * that vary month to month). Saving also adds a matching expense to the household ledger.
 */
export default function PayBillScreen() {
  const { billId, period } = useLocalSearchParams<{ billId: string; period: string }>();
  const router = useRouter();
  const { bills, payments, loading, pay } = useBills();
  const [amountText, setAmountText] = useState<string | null>(null);
  const [error, setError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  const bill = bills.find((b) => b.id === billId);
  if (loading) return null;
  if (!bill) return <Text style={{ padding: 16 }}>Bill not found.</Text>;
  const planned = billOccurrences(bill, payments, new Date()).find((o) => o.period === period);
  const text = amountText ?? (planned ? (planned.amountCentavos / 100).toFixed(2) : '');

  async function submit() {
    const centavos = parsePaymentAmount(text);
    if (centavos === null) return setError('Enter a valid amount, e.g. 1500 or 1499.50');
    setError(undefined);
    setBusy(true);
    try {
      await pay(bill!.id, period, centavos);
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Text style={{ fontSize: 20, fontWeight: '700' }}>
        {bill.name} · {period}
      </Text>
      <Input
        label="Amount paid (₱)"
        value={text}
        onChangeText={setAmountText}
        error={error}
        keyboardType="decimal-pad"
      />
      <Text style={{ color: colors.muted }}>
        This also adds an expense to the Household ledger (category: Bills).
      </Text>
      <Button title="Mark as paid" onPress={submit} loading={busy} />
    </ScrollView>
  );
}
