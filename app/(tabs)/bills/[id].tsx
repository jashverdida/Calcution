import { Alert, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useFamily } from '@/features/family';
import { BillForm, installmentProgress, useBills } from '@/features/bills';
import { Button } from '@/components/ui/button';
import { ListItem } from '@/components/ui/list-item';
import { toManilaDateString } from '@/lib/dates';
import { formatPHP } from '@/lib/money';
import { useT } from '@/lib/i18n';

/** Edit a bill, see installment progress and payment history, undo a payment, or delete it (admin). */
export default function BillDetailScreen() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { profile } = useFamily();
  const { bills, payments, loading, editBill, removeBill, undoPayment } = useBills();

  const bill = bills.find((b) => b.id === id);
  if (!profile || loading) return null;
  if (!bill) return <Text style={{ padding: 16 }}>Bill not found.</Text>;

  const history = payments
    .filter((p) => p.billId === bill.id)
    .sort((a, b) => b.period.localeCompare(a.period));
  const progress = bill.kind === 'installment' ? installmentProgress(bill, history) : null;

  function confirm(
    title: string,
    message: string,
    action: () => Promise<void>,
    destructiveLabel: string,
  ) {
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: destructiveLabel,
        style: 'destructive',
        onPress: async () => {
          try {
            await action();
          } catch (e) {
            Alert.alert('Something went wrong', e instanceof Error ? e.message : 'Try again');
          }
        },
      },
    ]);
  }

  return (
    <ScrollView>
      <BillForm
        initial={bill}
        submitLabel="Save changes"
        onSubmit={async (input) => {
          await editBill(bill.id, input);
          router.back();
        }}
      />
      <View style={{ padding: 16, gap: 8 }}>
        {progress ? (
          <Text style={{ fontWeight: '700' }}>
            Paid {progress.paidCount} of {bill.totalInstallments} · remaining{' '}
            {formatPHP(progress.remainingCentavos)}
          </Text>
        ) : null}
        <Text style={{ fontWeight: '700', marginTop: 8 }}>{t('Payment history')}</Text>
        {history.length === 0 ? <Text>{t('No payments yet.')}</Text> : null}
        {history.map((p) => (
          <ListItem
            key={p.id}
            title={`${p.period} · ${formatPHP(p.amountCentavos)}`}
            subtitle={`Paid ${toManilaDateString(p.paidAt)}`}
            right={
              <Button
                title="Undo"
                variant="secondary"
                onPress={() =>
                  confirm(
                    'Undo this payment?',
                    'The matching household expense is removed too.',
                    () => undoPayment(p.id),
                    'Undo',
                  )
                }
              />
            }
          />
        ))}
        {profile.role === 'admin' ? (
          <Button
            title="Delete bill"
            variant="secondary"
            onPress={() =>
              confirm(
                'Delete this bill?',
                'Reminders stop. Past payments stay in the household ledger.',
                async () => {
                  await removeBill(bill.id);
                  router.back();
                },
                'Delete',
              )
            }
          />
        ) : null}
      </View>
    </ScrollView>
  );
}
