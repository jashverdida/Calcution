/**
 * Form used to add or edit a household entry. Validation lives in `validateEntryForm`.
 * @module features/household/components/entry-form
 */
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { Input } from '@/components/ui/input';
import { toManilaDateString } from '@/lib/dates';
import { DEFAULT_HOUSEHOLD_CATEGORIES } from '../logic/categories';
import { validateEntryForm, type EntryFormValues } from '../logic/validate-entry';
import { ENTRY_TYPES, type EntryInput, type HouseholdEntry } from '../types';
import { DateField } from '@/components/ui/date-field';
import { colors } from '@/theme';
import { useT } from '@/lib/i18n';

/** Props for {@link EntryForm}. */
export interface EntryFormProps {
  /** Existing entry when editing; omit when adding. */
  initial?: HouseholdEntry;
  submitLabel: string;
  /** Called with validated data. May throw; the form shows the message. */
  onSubmit: (input: EntryInput) => Promise<void>;
}

const TYPE_LABELS = { add: 'Add money', deduction: 'Deduction', expense: 'Expense' } as const;

/** Type chips, amount, category (typed or quick-picked), note and date. */
export function EntryForm({ initial, submitLabel, onSubmit }: EntryFormProps) {
  const tr = useT();
  const [values, setValues] = useState<EntryFormValues>(() => ({
    type: initial?.type ?? 'expense',
    amountText: initial ? (initial.amountCentavos / 100).toFixed(2) : '',
    category: initial?.category ?? '',
    note: initial?.note ?? '',
    dateText: toManilaDateString(initial?.occurredAt ?? new Date()),
  }));
  const [errors, setErrors] = useState<ReturnType<typeof validateEntryForm>['errors']>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function set<K extends keyof EntryFormValues>(key: K, value: EntryFormValues[K]) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  async function submit() {
    const result = validateEntryForm(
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
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {ENTRY_TYPES.map((type) => (
          <Chip
            key={type}
            label={tr(TYPE_LABELS[type])}
            selected={values.type === type}
            onPress={() => set('type', type)}
          />
        ))}
      </View>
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
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8 }}
      >
        {DEFAULT_HOUSEHOLD_CATEGORIES.map((c) => (
          <Chip
            key={c}
            label={c}
            selected={values.category === c}
            onPress={() => set('category', c)}
          />
        ))}
      </ScrollView>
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
