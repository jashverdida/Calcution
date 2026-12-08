/**
 * The archive of store transactions, grouped by day. The store owner taps a sale to void it, a
 * payment to undo it, or an expense to edit it.
 * @module features/store/components/transactions-view
 */
import { useState } from 'react';
import { Alert, Pressable, SectionList, Text, View } from 'react-native';
import { EmptyState } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { ListItem } from '@/components/ui/list-item';
import { useT } from '@/lib/i18n';
import { formatPHP } from '@/lib/money';
import { colors, space } from '@/theme';
import { useProducts } from '../hooks/use-products';
import { useRestocks } from '../hooks/use-restocks';
import { useSales } from '../hooks/use-sales';
import { useStoreAccess } from '../hooks/use-store-access';
import { useStoreExpenses } from '../hooks/use-store-expenses';
import { useUtang } from '../hooks/use-utang';
import { transactionsByDay, type Transaction, type TransactionKind } from '../logic/transactions';
import { PrivateStoreNotice } from './private-store-notice';

/** Props for {@link TransactionsView}. */
export interface TransactionsViewProps {
  onNavigate: (href: string) => void;
}

const KINDS: { kind: TransactionKind; label: string }[] = [
  { kind: 'sale', label: 'Sales' },
  { kind: 'charge', label: 'Utang' },
  { kind: 'payment', label: 'Payments' },
  { kind: 'expense', label: 'Expenses' },
  { kind: 'restock', label: 'Restock' },
];

const LABEL: Record<TransactionKind, string> = {
  sale: 'Sale',
  charge: 'Utang',
  payment: 'Payment',
  expense: 'Expense',
  restock: 'Restock',
};

/** Filter chips and a day-by-day list. */
export function TransactionsView({ onNavigate }: TransactionsViewProps) {
  const t = useT();
  const { canRead, canWrite } = useStoreAccess();
  const { sales, loading, error, reload, undo } = useSales();
  const { expenses, reload: reloadExpenses } = useStoreExpenses();
  const { restocks, reload: reloadRestocks } = useRestocks();
  const { customers, entries, undoPayment, undoCharge, reload: reloadUtang } = useUtang();
  const { products } = useProducts();
  const [kind, setKind] = useState<TransactionKind | undefined>();
  if (!canRead) return <PrivateStoreNotice />;

  const days = transactionsByDay(
    {
      sales,
      expenses,
      entries,
      restocks,
      productNames: new Map(products.map((p) => [p.id, p.name])),
      customerNames: new Map(customers.map((c) => [c.id, c.name])),
    },
    kind,
  );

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

  function open(item: Transaction) {
    if (item.kind === 'sale') {
      confirm(
        'Void this sale?',
        `${item.qty} × ${item.name}\nStock goes back, and any utang charge is removed.`,
        'Void',
        () => undo(item.id, item.name),
      );
    } else if (item.kind === 'payment') {
      confirm('Undo this payment?', 'The balance goes back up.', 'Undo', () =>
        undoPayment(item.id),
      );
    } else if (item.kind === 'charge') {
      confirm('Remove this utang?', `${item.name}: the balance goes down.`, 'Remove', () =>
        undoCharge(item.id),
      );
    } else if (item.kind === 'expense') {
      onNavigate(`/store/expenses/${item.id}`);
    }
  }

  return (
    <SectionList
      sections={days}
      keyExtractor={(item) => `${item.kind}:${item.id}`}
      refreshing={loading}
      onRefresh={() =>
        void Promise.all([reload(), reloadExpenses(), reloadRestocks(), reloadUtang()])
      }
      contentContainerStyle={{ padding: space.lg }}
      ListHeaderComponent={
        <View style={{ gap: space.sm }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            <Chip label={t('All')} selected={!kind} onPress={() => setKind(undefined)} />
            {KINDS.map((k) => (
              <Chip
                key={k.kind}
                label={t(k.label)}
                selected={kind === k.kind}
                onPress={() => setKind(k.kind)}
              />
            ))}
          </View>
          {canWrite ? (
            <Text style={{ color: colors.muted }}>{t('Tap a sale or payment to undo it.')}</Text>
          ) : null}
          {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
        </View>
      }
      ListEmptyComponent={
        loading ? undefined : <EmptyState icon="time-outline" message="No transactions yet." />
      }
      renderSectionHeader={({ section }) => (
        <Text
          style={{
            paddingVertical: space.sm,
            fontWeight: '800',
            color: colors.muted,
            backgroundColor: colors.background,
          }}
        >
          {new Date(`${section.date}T12:00:00`).toDateString()}
        </Text>
      )}
      renderItem={({ item }) => {
        const incoming = item.kind === 'payment' || (item.kind === 'sale' && !item.onUtang);
        const outgoing = item.kind === 'expense' || item.kind === 'restock';
        return (
          <Pressable
            accessibilityRole="button"
            disabled={!canWrite || item.kind === 'restock'}
            onPress={() => open(item)}
          >
            <ListItem
              title={item.qty ? `${item.qty} × ${item.name}` : item.name}
              subtitle={`${t(LABEL[item.kind])}${item.onUtang ? ' · utang' : ''}`}
              right={
                <Text
                  style={{
                    fontWeight: '800',
                    color: incoming ? colors.success : outgoing ? colors.danger : colors.warning,
                  }}
                >
                  {incoming ? '+' : outgoing ? '-' : ''}
                  {formatPHP(item.amountCentavos)}
                </Text>
              }
            />
          </Pressable>
        );
      }}
    />
  );
}
