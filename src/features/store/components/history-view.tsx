/**
 * Recent sales, with the option to void one (store owner only).
 * @module features/store/components/history-view
 */
import { Alert, FlatList, Text } from 'react-native';
import { Button } from '@/components/ui/button';
import { ListItem } from '@/components/ui/list-item';
import { toManilaDateString } from '@/lib/dates';
import { formatPHP } from '@/lib/money';
import { useProducts } from '../hooks/use-products';
import { useSales } from '../hooks/use-sales';
import { useStoreAccess } from '../hooks/use-store-access';
import { useUtang } from '../hooks/use-utang';
import { PrivateStoreNotice } from './private-store-notice';
import { EmptyState } from '@/components/ui/card';
import { colors } from '@/theme';

/** The 300 most recent sales, newest first. */
export function HistoryView() {
  const { canRead, canWrite } = useStoreAccess();
  const { sales, loading, error, reload, undo } = useSales();
  const { products } = useProducts();
  const { customers } = useUtang();
  if (!canRead) return <PrivateStoreNotice />;

  const productName = new Map(products.map((p) => [p.id, p.name]));
  const customerName = new Map(customers.map((c) => [c.id, c.name]));

  function confirmVoid(saleId: string, name: string) {
    Alert.alert('Void this sale?', 'Stock goes back, and any utang charge is removed.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Void',
        style: 'destructive',
        onPress: () =>
          undo(saleId, name).catch((e) =>
            Alert.alert('Could not void', e instanceof Error ? e.message : 'Try again'),
          ),
      },
    ]);
  }

  return (
    <FlatList
      data={sales}
      keyExtractor={(s) => s.id}
      refreshing={loading}
      onRefresh={reload}
      contentContainerStyle={{ padding: 16 }}
      ListHeaderComponent={
        error ? <Text style={{ color: colors.danger }}>{error}</Text> : undefined
      }
      ListEmptyComponent={
        loading ? undefined : <EmptyState icon="time-outline" message="No sales yet." />
      }
      renderItem={({ item }) => (
        <ListItem
          title={`${item.qty} × ${productName.get(item.productId) ?? 'Removed product'}`}
          subtitle={`${toManilaDateString(item.soldAt)} · ${formatPHP(item.qty * item.unitPriceCentavos)}${
            item.customerId ? ` · utang: ${customerName.get(item.customerId) ?? 'customer'}` : ''
          }`}
          right={
            canWrite ? (
              <Button
                title="Void"
                variant="secondary"
                onPress={() => confirmVoid(item.id, productName.get(item.productId) ?? 'item')}
              />
            ) : undefined
          }
        />
      )}
    />
  );
}
