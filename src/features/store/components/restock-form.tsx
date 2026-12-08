/**
 * Form to add stock to a product. Validation lives in `validateRestockForm`.
 * @module features/store/components/restock-form
 */
import { useState } from 'react';
import { ScrollView, Switch, Text, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { Input } from '@/components/ui/input';
import { validateRestockForm } from '../logic/validate-store';
import type { Product } from '../types';
import { colors } from '@/theme';
import { useT } from '@/lib/i18n';

/** Props for {@link RestockForm}. */
export interface RestockFormProps {
  products: Product[];
  /** Product to preselect. */
  initialProductId?: string;
  /** Called with validated data. May throw; the form shows the message. */
  onSubmit: (params: {
    productId: string;
    qty: number;
    unitCostCentavos: number;
    updateCost: boolean;
  }) => Promise<void>;
}

/** Pick a product, enter how many pieces came in and what each cost. */
export function RestockForm({ products, initialProductId, onSubmit }: RestockFormProps) {
  const t = useT();
  const [productId, setProductId] = useState<string | null>(initialProductId ?? null);
  const [qtyText, setQtyText] = useState('');
  const [costText, setCostText] = useState('');
  const [updateCost, setUpdateCost] = useState(true);
  const [errors, setErrors] = useState<ReturnType<typeof validateRestockForm>['errors']>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function pick(product: Product) {
    setProductId(product.id);
    setCostText((product.unitCostCentavos / 100).toFixed(2));
  }

  async function submit() {
    setSubmitError(null);
    if (!productId) return setSubmitError('Choose a product first');
    const result = validateRestockForm({ qtyText, costText });
    setErrors(result.errors);
    if (!result.valid || !result.value) return;
    setBusy(true);
    try {
      await onSubmit({ productId, ...result.value, updateCost });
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
      <Text style={{ fontWeight: '700' }}>{t('Product')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {products.map((p) => (
          <Chip key={p.id} label={p.name} selected={productId === p.id} onPress={() => pick(p)} />
        ))}
      </View>
      <Input
        label="Pieces received"
        value={qtyText}
        onChangeText={setQtyText}
        error={errors.qty}
        keyboardType="number-pad"
      />
      <Input
        label="Cost per piece (₱)"
        value={costText}
        onChangeText={setCostText}
        error={errors.cost}
        keyboardType="decimal-pad"
      />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ flexShrink: 1 }}>Use this as the product&apos;s new cost</Text>
        <Switch value={updateCost} onValueChange={setUpdateCost} />
      </View>
      {submitError ? <Text style={{ color: colors.danger }}>{submitError}</Text> : null}
      <Button title="Add stock" onPress={submit} loading={busy} />
    </ScrollView>
  );
}
