/**
 * Form to add or edit a product. Validation lives in `validateProductForm`.
 * @module features/store/components/product-form
 */
import { useState } from 'react';
import { ScrollView, Text } from 'react-native';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ItemPicker } from './item-picker';
import { validateProductForm, type ProductFormValues } from '../logic/validate-store';
import type { Product, ProductInput } from '../types';
import { colors } from '@/theme';

/** Props for {@link ProductForm}. */
export interface ProductFormProps {
  /** Existing product when editing. */
  initial?: Product;
  submitLabel: string;
  /** Called with validated data. May throw; the form shows the message. */
  onSubmit: (input: ProductInput) => Promise<void>;
}

const pesos = (centavos: number) => (centavos / 100).toFixed(2);

/** Name, cost (puhunan), selling price, stock count and low-stock alert level. */
export function ProductForm({ initial, submitLabel, onSubmit }: ProductFormProps) {
  const [values, setValues] = useState<ProductFormValues>(() => ({
    name: initial?.name ?? '',
    costText: initial ? pesos(initial.unitCostCentavos) : '',
    priceText: initial ? pesos(initial.unitPriceCentavos) : '',
    stockText: initial ? String(initial.stockQty) : '0',
    thresholdText: initial ? String(initial.lowStockThreshold) : '0',
  }));
  const [errors, setErrors] = useState<ReturnType<typeof validateProductForm>['errors']>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [picking, setPicking] = useState(!initial);

  function set<K extends keyof ProductFormValues>(key: K, value: string) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  async function submit() {
    const result = validateProductForm(values);
    setErrors(result.errors);
    setSubmitError(null);
    if (!result.valid || !result.value) return;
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
      {initial ? null : picking ? (
        <ItemPicker
          own={[]}
          taken={new Set()}
          onPick={(name) => {
            set('name', name);
            setPicking(false);
          }}
        />
      ) : (
        <Button title="Search the item list" variant="secondary" onPress={() => setPicking(true)} />
      )}
      <Input
        label="Product name"
        value={values.name}
        onChangeText={(t) => set('name', t)}
        error={errors.name}
      />
      <Input
        label="Cost per piece / puhunan (₱)"
        value={values.costText}
        onChangeText={(t) => set('costText', t)}
        error={errors.cost}
        keyboardType="decimal-pad"
      />
      <Input
        label="Selling price per piece (₱)"
        value={values.priceText}
        onChangeText={(t) => set('priceText', t)}
        error={errors.price}
        keyboardType="decimal-pad"
      />
      <Input
        label={initial ? 'Stock on hand (change to correct a miscount)' : 'Stock on hand'}
        value={values.stockText}
        onChangeText={(t) => set('stockText', t)}
        error={errors.stock}
        keyboardType="number-pad"
      />
      <Input
        label="Warn me when stock is this low (0 = never)"
        value={values.thresholdText}
        onChangeText={(t) => set('thresholdText', t)}
        error={errors.threshold}
        keyboardType="number-pad"
      />
      {submitError ? <Text style={{ color: colors.danger }}>{submitError}</Text> : null}
      <Button title={submitLabel} onPress={submit} loading={busy} />
    </ScrollView>
  );
}
