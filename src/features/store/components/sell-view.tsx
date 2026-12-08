/**
 * The Store home screen: sell products with as few taps as possible.
 * One tap on a product sells 1 piece (or the quantity set with +/-) for cash and shows an Undo.
 * Switch on "Utang" and pick a customer to sell on credit; the customer stays selected.
 * @module features/store/components/sell-view
 */
import { useEffect, useRef, useState } from 'react';
import { Alert, FlatList, Switch, Text, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { formatPHP } from '@/lib/money';
import { useProducts } from '../hooks/use-products';
import { useSales } from '../hooks/use-sales';
import { useStoreAccess } from '../hooks/use-store-access';
import { useUtang } from '../hooks/use-utang';
import { lowStockProducts, oversellWarning } from '../logic/stock';
import type { Product } from '../types';
import { PrivateStoreNotice } from './private-store-notice';
import { ProductRow } from './product-row';
import { ShortcutGrid, type Shortcut } from './shortcut-grid';
import { colors } from '@/theme';
import { useT } from '@/lib/i18n';

/** Props for {@link SellView}. */
export interface SellViewProps {
  /** Navigate to another Store screen, e.g. `/store/utang`. */
  onNavigate: (href: string) => void;
}

const SHORTCUTS: Shortcut[] = [
  { label: 'Lista', icon: 'cart', href: '/store/lista' },
  { label: 'Calculator', icon: 'calculator', href: '/store/calculator' },
  { label: 'Utang', icon: 'people', href: '/store/utang' },
  { label: 'Profit', icon: 'trending-up', href: '/store/profit' },
  { label: 'Products', icon: 'cube', href: '/store/products' },
  { label: 'Restock', icon: 'add-circle', href: '/store/restock' },
  { label: 'Expenses', icon: 'cash', href: '/store/expenses' },
  { label: 'Transactions', icon: 'swap-vertical', href: '/store/transactions' },
];

/** How long the Undo bar stays visible. */
const UNDO_MS = 6000;

/** Sell screen with shortcuts to the other Store screens. */
export function SellView({ onNavigate }: SellViewProps) {
  const t = useT();
  const { canRead, canWrite } = useStoreAccess();
  const { products, loading, error, reload } = useProducts();
  const { sell, undo } = useSales();
  const { customers } = useUtang();
  const [qtyById, setQtyById] = useState<Record<string, number>>({});
  const [utangOn, setUtangOn] = useState(false);
  const [customerId, setCustomerId] = useState<string | null>(null);
  const [last, setLast] = useState<{ saleId: string; productName: string; text: string } | null>(
    null,
  );
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  if (!canRead) return <PrivateStoreNotice />;

  async function sellProduct(product: Product) {
    const qty = qtyById[product.id] ?? 1;
    if (utangOn && !customerId) {
      Alert.alert('Choose a customer', 'Pick who is buying on utang first.');
      return;
    }
    try {
      const saleId = await sell(product, qty, utangOn ? (customerId ?? undefined) : undefined);
      setQtyById((q) => ({ ...q, [product.id]: 1 }));
      const total = formatPHP(qty * product.unitPriceCentavos);
      const warning = oversellWarning(product, qty);
      setLast({
        saleId,
        productName: product.name,
        text: `Sold ${qty} × ${product.name} (${total})${utangOn ? ' on utang' : ''}${warning ? `\n${warning}` : ''}`,
      });
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setLast(null), UNDO_MS);
    } catch (e) {
      Alert.alert('Could not record the sale', e instanceof Error ? e.message : 'Try again');
    }
  }

  async function undoLast() {
    if (!last) return;
    const { saleId, productName } = last;
    setLast(null);
    try {
      await undo(saleId, productName);
    } catch (e) {
      Alert.alert('Could not undo', e instanceof Error ? e.message : 'Try again');
    }
  }

  const low = lowStockProducts(products);

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        data={products}
        keyExtractor={(p) => p.id}
        refreshing={loading}
        onRefresh={reload}
        contentContainerStyle={{ padding: 16 }}
        ListHeaderComponent={
          <View style={{ gap: 10, marginBottom: 12 }}>
            <ShortcutGrid
              onNavigate={onNavigate}
              shortcuts={SHORTCUTS.filter((item) => canWrite || item.href !== '/store/restock')}
            />
            {canWrite ? (
              <>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <Text style={{ fontWeight: '700' }}>{t('Sell on utang')}</Text>
                  <Switch value={utangOn} onValueChange={setUtangOn} />
                </View>
                {utangOn ? (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {customers.map((c) => (
                      <Chip
                        key={c.id}
                        label={c.name}
                        selected={customerId === c.id}
                        onPress={() => setCustomerId(c.id)}
                      />
                    ))}
                    <Chip
                      label={t('+ New customer')}
                      onPress={() => onNavigate('/store/utang/new')}
                    />
                  </View>
                ) : null}
              </>
            ) : (
              <Text style={{ color: colors.muted }}>View only: the store owner records sales.</Text>
            )}
            {low.length > 0 ? (
              <Text style={{ color: colors.warning }}>
                Restock soon: {low.map((p) => p.name).join(', ')}
              </Text>
            ) : null}
            {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
          </View>
        }
        ListEmptyComponent={
          loading ? undefined : (
            <View style={{ gap: 8 }}>
              <Text>No products yet.</Text>
              {canWrite ? (
                <Button title="Add a product" onPress={() => onNavigate('/store/products/new')} />
              ) : null}
            </View>
          )
        }
        renderItem={({ item }) => (
          <ProductRow
            product={item}
            qty={qtyById[item.id] ?? 1}
            onQtyChange={(qty) => setQtyById((q) => ({ ...q, [item.id]: qty }))}
            onSell={() => void sellProduct(item)}
            disabled={!canWrite}
          />
        )}
      />
      {last ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            padding: 12,
            backgroundColor: colors.text,
          }}
        >
          <Text style={{ color: colors.onPrimary, flexShrink: 1 }}>{last.text}</Text>
          <Button title="Undo" variant="secondary" onPress={() => void undoLast()} />
        </View>
      ) : null}
    </View>
  );
}
