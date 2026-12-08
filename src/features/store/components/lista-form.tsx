/**
 * Form to add or edit a lista item. Picking a store product fills in its name and cost.
 * Validation lives in `validateListaForm`.
 * @module features/store/components/lista-form
 */
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { Input } from '@/components/ui/input';
import { validateListaForm, type ListaFormResult } from '../logic/lista';
import { itemSuggestions } from '../logic/suggestions';
import type { Product, ShoppingItem, ShoppingItemInput } from '../types';
import { colors } from '@/theme';
import { useT } from '@/lib/i18n';

/** Props for {@link ListaForm}. */
export interface ListaFormProps {
  products: Product[];
  /** The item being edited, if any. */
  initial?: ShoppingItem;
  submitLabel: string;
  /** Called with validated data. May throw; the form shows the message. */
  onSubmit: (input: ShoppingItemInput) => Promise<void>;
}

/** Item name, quantity, price and the store product it restocks. */
export function ListaForm({ products, initial, submitLabel, onSubmit }: ListaFormProps) {
  const t = useT();
  const [name, setName] = useState(initial?.name ?? '');
  const [qtyText, setQtyText] = useState(String(initial?.qty ?? 1));
  const [priceText, setPriceText] = useState(
    initial?.unitPriceCentavos ? (initial.unitPriceCentavos / 100).toFixed(2) : '',
  );
  const [productId, setProductId] = useState(initial?.productId ?? null);
  const [errors, setErrors] = useState<ListaFormResult['errors']>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function pick(product: Product) {
    if (productId === product.id) return setProductId(null);
    setProductId(product.id);
    setName(product.name);
    setPriceText((product.unitCostCentavos / 100).toFixed(2));
  }

  async function submit() {
    setSubmitError(null);
    const result = validateListaForm({ name, qtyText, priceText, productId });
    setErrors(result.errors);
    if (!result.value) return;
    setBusy(true);
    try {
      await onSubmit(result.value);
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : 'Could not save');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, gap: 12 }}
      keyboardShouldPersistTaps="handled"
    >
      {products.length > 0 ? (
        <>
          <Text style={{ fontWeight: '700' }}>{t('Store product (optional)')}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {products.map((p) => (
              <Chip
                key={p.id}
                label={p.name}
                selected={productId === p.id}
                onPress={() => pick(p)}
              />
            ))}
          </View>
        </>
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {itemSuggestions({ remembered: [], products: [], onList: products.map((p) => p.name) }).map(
          (suggestion) => (
            <Chip
              key={suggestion}
              label={suggestion}
              selected={name === suggestion}
              onPress={() => {
                setProductId(null);
                setName(suggestion);
              }}
            />
          ),
        )}
      </View>
      <Input label="Item" value={name} onChangeText={setName} error={errors.name} />
      <Input
        label="Quantity (pieces)"
        value={qtyText}
        onChangeText={setQtyText}
        error={errors.qty}
        keyboardType="number-pad"
      />
      <Input
        label="Price per piece (₱)"
        value={priceText}
        onChangeText={setPriceText}
        error={errors.price}
        keyboardType="decimal-pad"
      />
      {submitError ? <Text style={{ color: colors.danger }}>{submitError}</Text> : null}
      <Button title={submitLabel} onPress={submit} loading={busy} />
    </ScrollView>
  );
}
