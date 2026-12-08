/**
 * Product list: prices, cost, stock and status. Tap a product to edit (store owner only).
 * @module features/store/components/products-view
 */
import { FlatList, Pressable, Text, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { ListItem } from '@/components/ui/list-item';
import { formatPHP } from '@/lib/money';
import { useProducts } from '../hooks/use-products';
import { useStoreAccess } from '../hooks/use-store-access';
import { stockStatus } from '../logic/stock';
import { PrivateStoreNotice } from './private-store-notice';
import { EmptyState } from '@/components/ui/card';
import { colors } from '@/theme';

/** Props for {@link ProductsView}. */
export interface ProductsViewProps {
  onNavigate: (href: string) => void;
}

/** All products with price, cost and stock. */
export function ProductsView({ onNavigate }: ProductsViewProps) {
  const { canRead, canWrite } = useStoreAccess();
  const { products, loading, error, reload } = useProducts();
  if (!canRead) return <PrivateStoreNotice />;
  return (
    <FlatList
      data={products}
      keyExtractor={(p) => p.id}
      refreshing={loading}
      onRefresh={reload}
      contentContainerStyle={{ padding: 16 }}
      ListHeaderComponent={
        <View style={{ gap: 8, marginBottom: 12 }}>
          {canWrite ? (
            <Button title="Add product" onPress={() => onNavigate('/store/products/new')} />
          ) : null}
          {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
        </View>
      }
      ListEmptyComponent={
        loading ? undefined : <EmptyState icon="cube-outline" message="No products yet." />
      }
      renderItem={({ item }) => (
        <Pressable
          disabled={!canWrite}
          onPress={() => onNavigate(`/store/products/${item.id}`)}
          accessibilityRole="button"
        >
          <ListItem
            title={item.name}
            subtitle={`Price ${formatPHP(item.unitPriceCentavos)} · cost ${formatPHP(item.unitCostCentavos)} · ${stockStatus(item) === 'ok' ? 'stock' : stockStatus(item)} ${item.stockQty}`}
          />
        </Pressable>
      )}
    />
  );
}
