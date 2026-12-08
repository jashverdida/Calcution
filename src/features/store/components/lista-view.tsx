/**
 * The grocery list screen: totals and budget on top, type to add, tap an item to tick it into the
 * cart. Ticked items move to the bottom.
 * @module features/store/components/lista-view
 */
import { useState } from 'react';
import { Alert, FlatList, Text, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatPHP, pesosToCentavos } from '@/lib/money';
import { useLista } from '../hooks/use-lista';
import { useProducts } from '../hooks/use-products';
import { useStoreAccess } from '../hooks/use-store-access';
import { listaTotals, restockableItems, sortForShopping } from '../logic/lista';
import { itemSuggestions } from '../logic/suggestions';
import { ListaRow } from './lista-row';
import { Chip } from '@/components/ui/chip';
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
    remembered,
    addItem,
    saveItem,
    removeItem,
    restockChecked,
  } = useLista();
  const { products } = useProducts();
  const [budgetText, setBudgetText] = useState<string | null>(null);
  const [newName, setNewName] = useState('');

  if (!canRead) return <PrivateStoreNotice />;

  const totals = listaTotals(items, budgetCentavos);
  const restockable = restockableItems(items, new Set(products.map((p) => p.id)));
  const checked = items.filter((i) => i.checked);

  /** Adds what was typed as 1 piece with no price; details can be filled in later. */
  function quickAdd(text = newName) {
    const name = text.trim();
    if (!name) return;
    setNewName('');
    // A store product with the same name is linked, with its cost as the estimate.
    const product = products.find((p) => p.name.toLowerCase() === name.toLowerCase());
    void addItem({
      name,
      qty: 1,
      unitPriceCentavos: product?.unitCostCentavos ?? 0,
      productId: product?.id ?? null,
    }).catch(fail);
  }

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
      data={sortForShopping(items)}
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
          {totals.allCentavos > 0 || items.length > 0 ? (
            <Text style={{ color: colors.muted, fontWeight: '700' }}>
              {t('{done} of {total} in cart', { done: checked.length, total: items.length })}
            </Text>
          ) : null}
          <Input
            label="Budget (₱)"
            icon="wallet-outline"
            placeholder="0.00"
            value={budgetText ?? (budgetCentavos === null ? '' : String(budgetCentavos / 100))}
            onChangeText={(text) => {
              setBudgetText(text);
              void setBudget(pesosToCentavos(text)).catch(fail);
            }}
            keyboardType="decimal-pad"
          />
          {canWrite ? (
            <>
              <Input
                label="Add item"
                icon="add-circle-outline"
                placeholder={t('Type a name, then press enter')}
                value={newName}
                onChangeText={setNewName}
                onSubmitEditing={() => quickAdd()}
                returnKeyType="done"
                submitBehavior="submit"
              />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {itemSuggestions({
                  remembered,
                  products: products.map((p) => p.name),
                  onList: items.map((i) => i.name),
                  typed: newName,
                }).map((name) => (
                  <Chip key={name} label={`+ ${name}`} onPress={() => quickAdd(name)} />
                ))}
              </View>
              <Button
                title="Pick from products"
                variant="secondary"
                onPress={() => onNavigate('/store/lista/new')}
              />
            </>
          ) : null}
          {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
        </View>
      }
      ListEmptyComponent={
        loading ? undefined : <EmptyState icon="cart-outline" message="Nothing on the list yet." />
      }
      renderItem={({ item }) => (
        <ListaRow
          item={item}
          readOnly={!canWrite}
          onChange={(next) => void saveItem(next).catch(fail)}
          onEdit={() => onNavigate(`/store/lista/${item.id}`)}
        />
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
