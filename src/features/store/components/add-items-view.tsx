/**
 * Add several items to the lista in a row: search or browse, tap, repeat.
 * @module features/store/components/add-items-view
 */
import { Alert, ScrollView } from 'react-native';
import { Button } from '@/components/ui/button';
import { space } from '@/theme';
import { useLista } from '../hooks/use-lista';
import { useProducts } from '../hooks/use-products';
import { ItemPicker } from './item-picker';

/** Props for {@link AddItemsView}. */
export interface AddItemsViewProps {
  /** Go back to the lista. */
  onDone: () => void;
}

/** The picker; each tap adds 1 piece. A matching store product is linked with its cost. */
export function AddItemsView({ onDone }: AddItemsViewProps) {
  const { items, remembered, addItem } = useLista();
  const { products } = useProducts();

  function add(name: string) {
    const product = products.find((p) => p.name.toLowerCase() === name.toLowerCase());
    void addItem({
      name,
      qty: 1,
      unitPriceCentavos: product?.unitCostCentavos ?? 0,
      productId: product?.id ?? null,
    }).catch((e) => Alert.alert('Could not save', e instanceof Error ? e.message : 'Try again'));
  }

  return (
    <ScrollView
      contentContainerStyle={{ padding: space.lg, gap: space.md }}
      keyboardShouldPersistTaps="handled"
    >
      <Button title="Done" onPress={onDone} />
      <ItemPicker
        own={[...remembered, ...products.map((p) => p.name)]}
        taken={new Set(items.map((i) => i.name.toLowerCase()))}
        onPick={add}
      />
    </ScrollView>
  );
}
