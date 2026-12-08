/**
 * One customer's utang: balance, adding an amount, recording a payment (partial allowed), history.
 * @module features/store/components/customer-view
 */
import { useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ListItem } from '@/components/ui/list-item';
import { toManilaDateString } from '@/lib/dates';
import { formatPHP, pesosToCentavos } from '@/lib/money';
import { useStoreAccess } from '../hooks/use-store-access';
import { useUtang } from '../hooks/use-utang';
import { canRemoveCharge, customerBalance, validatePayment } from '../logic/credit';
import { PrivateStoreNotice } from './private-store-notice';
import { colors } from '@/theme';
import { useT } from '@/lib/i18n';

/** Props for {@link CustomerView}. */
export interface CustomerViewProps {
  customerId: string;
  /** Called after the customer is archived. */
  onDeleted: () => void;
}

/** Balance, payment form and movement history for a customer. */
export function CustomerView({ customerId, onDeleted }: CustomerViewProps) {
  const t = useT();
  const { canRead, canWrite } = useStoreAccess();
  const { customers, entries, loading, pay, undoPayment, addCharge, undoCharge, removeCustomer } =
    useUtang();
  const [amountText, setAmountText] = useState('');
  const [chargeText, setChargeText] = useState('');
  const [chargeError, setChargeError] = useState<string | undefined>();
  const [error, setError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  if (!canRead) return <PrivateStoreNotice />;
  const customer = customers.find((c) => c.id === customerId);
  if (loading) return null;
  if (!customer) return <Text style={{ padding: 16 }}>Customer not found.</Text>;

  const owed = customerBalance(entries, customerId);
  const history = entries
    .filter((e) => e.customerId === customerId)
    .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));

  async function submitPayment(centavos: number | null) {
    const problem =
      centavos === null
        ? 'Enter a valid amount, e.g. 50 or 50.50'
        : validatePayment(centavos, owed);
    setError(problem ?? undefined);
    if (problem || centavos === null) return;
    setBusy(true);
    try {
      await pay(customerId, centavos);
      setAmountText('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save');
    } finally {
      setBusy(false);
    }
  }

  async function submitCharge() {
    const centavos = pesosToCentavos(chargeText);
    if (!centavos) return setChargeError('Enter a valid amount, e.g. 50 or 50.50');
    setChargeError(undefined);
    try {
      await addCharge(customerId, centavos);
      setChargeText('');
    } catch (e) {
      setChargeError(e instanceof Error ? e.message : 'Could not save');
    }
  }

  function confirm(title: string, message: string, label: string, action: () => Promise<void>) {
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: label,
        style: 'destructive',
        onPress: () =>
          action().catch((e) =>
            Alert.alert('Something went wrong', e instanceof Error ? e.message : 'Try again'),
          ),
      },
    ]);
  }

  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, gap: 12 }}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={{ fontSize: 22, fontWeight: '700' }}>{customer.name}</Text>
      {customer.note ? <Text>{customer.note}</Text> : null}
      <Text>{t('Owes')}</Text>
      <Text
        style={{
          fontSize: 32,
          fontWeight: '800',
          color: owed > 0 ? colors.danger : colors.success,
        }}
      >
        {formatPHP(owed)}
      </Text>

      {canWrite ? (
        <Card>
          <Input
            label="Add utang (₱)"
            icon="add-circle-outline"
            placeholder="0.00"
            value={chargeText}
            onChangeText={setChargeText}
            error={chargeError}
            keyboardType="decimal-pad"
          />
          <Button title="Add to utang" onPress={() => void submitCharge()} />
        </Card>
      ) : null}

      {canWrite && owed > 0 ? (
        <View style={{ gap: 8 }}>
          <Input
            label="Payment (₱)"
            value={amountText}
            onChangeText={setAmountText}
            error={error}
            keyboardType="decimal-pad"
          />
          <Button
            title="Record payment"
            onPress={() => void submitPayment(pesosToCentavos(amountText))}
            loading={busy}
          />
          <Button
            title={t('Paid in full ({amount})', { amount: formatPHP(owed) })}
            variant="secondary"
            onPress={() => void submitPayment(owed)}
            loading={busy}
          />
        </View>
      ) : null}

      <Text style={{ fontWeight: '700', marginTop: 8 }}>{t('History')}</Text>
      {history.length === 0 ? <Text>No utang yet.</Text> : null}
      {history.map((e) => (
        <ListItem
          key={e.id}
          title={`${e.type === 'charge' ? 'Utang' : 'Payment'} · ${formatPHP(e.amountCentavos)}`}
          subtitle={toManilaDateString(e.occurredAt)}
          right={
            canWrite && (e.type === 'payment' || e.saleId === null) ? (
              <Button
                title="Undo"
                variant="secondary"
                onPress={() => {
                  if (e.type === 'payment') {
                    confirm('Undo this payment?', 'The balance goes back up.', 'Undo', () =>
                      undoPayment(e.id),
                    );
                  } else if (canRemoveCharge(e.amountCentavos, owed)) {
                    confirm('Remove this utang?', 'The balance goes down.', 'Remove', () =>
                      undoCharge(e.id),
                    );
                  } else {
                    Alert.alert('Already partly paid', 'Undo the payment first.');
                  }
                }}
              />
            ) : undefined
          }
        />
      ))}
      {canWrite && owed === 0 ? (
        <Button
          title="Remove customer"
          variant="secondary"
          onPress={() =>
            confirm('Remove this customer?', 'Their history is kept.', 'Remove', async () => {
              await removeCustomer(customerId);
              onDeleted();
            })
          }
        />
      ) : null}
    </ScrollView>
  );
}
