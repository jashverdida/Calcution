/**
 * The grocery list screen: totals and budget on top, tap an item to tick it into the cart.
 * @module features/store/components/lista-view
 */
import { useState } from 'react';
import { Alert, FlatList, Pressable, Text, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatPHP, pesosToCentavos } from '@/lib/money';
import { useLista } from '../hooks/use-lista';
import { useProducts } from '../hooks/use-products';
import { useStoreAccess } from '../hooks/use-store-access';
import { listaTotals, restockableItems } from '../logic/lista';
import { PrivateStoreNotice } from './private-store-notice';
import { EmptyState, Hero } from '@/components/ui/card';
import { colors } from '@/theme';
import { useT } from '@/lib/i18n';

/** Props for {@link ListaView}. */
export interface ListaViewProps {
  /** Navigate to another Store screen. */
  onNavigate: (href: string) => void;
}

const fail = (e: unknown) =>
  Alert.alert('Could not save', e instanceof Error ? e.message : 'Try again');

/** Lista with budget, running totals and "save as restock". */
export function ListaView({ onNavigate }: ListaViewProps) {
  const t = useT();
  const { canRead, canWrite } = useStoreAccess();
  const {
    items,
    loading,
    error,
    reload,
    budgetCentavos,
    setBudget,
    saveItem,
    removeItem,
    restockChecked,
  } = useLista();
  const { products } = useProducts();
  const [budgetText, setBudgetText] = useState<string | null>(null);

  if (!canRead) return <PrivateStoreNotice />;

  const totals = listaTotals(items, budgetCentavos);
  const restockable = restockableItems(items, new Set(products.map((p) => p.id)));
  const checked = items.filter((i) => i.checked);

  function confirmRestock() {
    Alert.alert(
      'Save as restock?',
      `${restockable.map((i) => `${i.qty} × ${i.name} at ${formatPHP(i.unitPriceCentavos)}`).join('\n')}\n\nCheck that these are the prices you paid.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Save', onPress: () => void restockChecked(products).catch(fail) },
      ],
    );
  }

  function confirmClear() {
    Alert.alert('Remove ticked items?', 'They will not be saved as restocks.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => void Promise.all(checked.map(removeItem)).catch(fail),
      },
    ]);
  }

  return (
    <FlatList
      data={items}
      keyExtractor={(i) => i.id}
      refreshing={loading}
      onRefresh={reload}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ padding: 16, gap: 8 }}
      ListHeaderComponent={
        <View style={{ gap: 8 }}>
          <Hero label="In cart" value={formatPHP(totals.cartCentavos)}>
            <Text style={{ color: colors.onPrimary }}>
              {t('Whole list: {amount}', { amount: formatPHP(totals.allCentavos) })}
            </Text>
            {totals.leftCentavos !== null ? (
              <Text style={{ fontSize: 20, fontWeight: '800', color: colors.onPrimary }}>
                {totals.leftCentavos < 0
                  ? `⚠️ ${t('Over budget by {amount}', { amount: formatPHP(-totals.leftCentavos) })}`
                  : t('Left: {amount}', { amount: formatPHP(totals.leftCentavos) })}
              </Text>
            ) : null}
          </Hero>
          <Input
            label="Budget (₱)"
            value={budgetText ?? (budgetCentavos === null ? '' : String(budgetCentavos / 100))}
            onChangeText={(text) => {
              setBudgetText(text);
              void setBudget(pesosToCentavos(text)).catch(fail);
            }}
            keyboardType="decimal-pad"
          />
          {canWrite ? (
            <Button title="Add item" onPress={() => onNavigate('/store/lista/new')} />
          ) : null}
          {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
        </View>
      }
      ListEmptyComponent={
        loading ? undefined : <EmptyState icon="cart-outline" message="Nothing on the list yet." />
      }
      renderItem={({ item }) => (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            paddingHorizontal: 12,
            backgroundColor: colors.surface,
            borderRadius: 12,
          }}
        >
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: item.checked }}
            disabled={!canWrite}
            onPress={() => void saveItem({ ...item, checked: !item.checked }).catch(fail)}
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              minHeight: 64,
            }}
          >
            <Text style={{ fontSize: 26 }}>{item.checked ? '✅' : '⬜'}</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 18 }}>
                {item.qty} × {item.name}
              </Text>
              <Text style={{ color: colors.muted }}>
                {item.unitPriceCentavos
                  ? `${formatPHP(item.unitPriceCentavos)} each · ${formatPHP(item.qty * item.unitPriceCentavos)}`
                  : 'No price yet'}
              </Text>
            </View>
          </Pressable>
          {canWrite ? (
            <Button
              title="Edit"
              variant="secondary"
              onPress={() => onNavigate(`/store/lista/${item.id}`)}
            />
          ) : null}
        </View>
      )}
      ListFooterComponent={
        canWrite && checked.length > 0 ? (
          <View style={{ gap: 8, marginTop: 8 }}>
            {restockable.length > 0 ? (
              <Button
                title={t('Save {count} as restock', { count: restockable.length })}
                onPress={confirmRestock}
              />
            ) : null}
            <Button title="Remove ticked items" variant="secondary" onPress={confirmClear} />
          </View>
        ) : undefined
      }
    />
  );
}
