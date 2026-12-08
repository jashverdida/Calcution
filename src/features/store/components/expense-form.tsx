/**
 * Form to add or edit a store expense. Validation lives in `validateExpenseForm`.
 * @module features/store/components/expense-form
 */
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { Input } from '@/components/ui/input';
import { toManilaDateString } from '@/lib/dates';
import { DEFAULT_STORE_EXPENSE_CATEGORIES } from '../logic/categories';
import { validateExpenseForm, type ExpenseFormValues } from '../logic/validate-store';
import type { StoreExpense, StoreExpenseInput } from '../types';
import { DateField } from '@/components/ui/date-field';
import { colors } from '@/theme';

/** Props for {@link ExpenseForm}. */
export interface ExpenseFormProps {
  /** Existing expense when editing. */
  initial?: StoreExpense;
  submitLabel: string;
  /** Called with validated data. May throw; the form shows the message. */
  onSubmit: (input: StoreExpenseInput) => Promise<void>;
}

/** Amount, category (typed or quick-picked), note and date. */
export function ExpenseForm({ initial, submitLabel, onSubmit }: ExpenseFormProps) {
  const [values, setValues] = useState<ExpenseFormValues>(() => ({
    amountText: initial ? (initial.amountCentavos / 100).toFixed(2) : '',
    category: initial?.category ?? '',
    note: initial?.note ?? '',
    dateText: toManilaDateString(initial?.occurredAt ?? new Date()),
  }));
  const [errors, setErrors] = useState<ReturnType<typeof validateExpenseForm>['errors']>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function set<K extends keyof ExpenseFormValues>(key: K, value: string) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  async function submit() {
    const result = validateExpenseForm(
      values,
      new Date(),
      initial ? new Date(initial.occurredAt) : undefined,
    );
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
      <Input
        label="Amount (₱)"
        value={values.amountText}
        onChangeText={(t) => set('amountText', t)}
        error={errors.amount}
        keyboardType="decimal-pad"
      />
      <Input
        label="Category"
        value={values.category}
        onChangeText={(t) => set('category', t)}
        error={errors.category}
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {DEFAULT_STORE_EXPENSE_CATEGORIES.map((c) => (
          <Chip
            key={c}
            label={c}
            selected={values.category === c}
            onPress={() => set('category', c)}
          />
        ))}
      </View>
      <Input label="Note (optional)" value={values.note} onChangeText={(t) => set('note', t)} />
      <DateField
        label="Date"
        value={values.dateText}
        onChange={(t) => set('dateText', t)}
        error={errors.date}
        max={toManilaDateString(new Date())}
      />
      {submitError ? <Text style={{ color: colors.danger }}>{submitError}</Text> : null}
      <Button title={submitLabel} onPress={submit} loading={busy} />
    </ScrollView>
  );
}
