/**
 * Form used to add or edit a bill or installment plan. Validation lives in `validateBillForm`.
 * @module features/bills/components/bill-form
 */
import { useState } from 'react';
import { ScrollView, Switch, Text, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { Input } from '@/components/ui/input';
import { toManilaDateString } from '@/lib/dates';
import { formatPHP } from '@/lib/money';
import { installmentAmount } from '../logic/installments';
import { validateBillForm, type BillFormValues } from '../logic/validate-bill';
import type { Bill, BillInput } from '../types';
import { DateField } from '@/components/ui/date-field';
import { colors } from '@/theme';
import { useT } from '@/lib/i18n';

/** Props for {@link BillForm}. */
export interface BillFormProps {
  /** Existing bill when editing (its kind is then fixed). */
  initial?: Bill;
  submitLabel: string;
  /** Called with validated data. May throw; the form shows the message. */
  onSubmit: (input: BillInput) => Promise<void>;
}

function pesos(centavos: number | null): string {
  return centavos === null ? '' : (centavos / 100).toFixed(2);
}

/** Kind chips (new bills only), name, amounts, due day, start date, reminder days, active switch. */
export function BillForm({ initial, submitLabel, onSubmit }: BillFormProps) {
  const t = useT();
  const [values, setValues] = useState<BillFormValues>(() => ({
    kind: initial?.kind ?? 'recurring',
    name: initial?.name ?? '',
    amountText: initial?.kind === 'recurring' ? pesos(initial.amountCentavos) : '',
    totalAmountText: pesos(initial?.totalAmountCentavos ?? null),
    installmentsText: initial?.totalInstallments?.toString() ?? '',
    dueDayText: initial?.dueDay.toString() ?? '',
    startDate: initial?.startDate ?? toManilaDateString(new Date()),
    remindDaysText: (initial?.remindDaysBefore ?? 3).toString(),
    active: initial?.active ?? true,
  }));
  const [errors, setErrors] = useState<ReturnType<typeof validateBillForm>['errors']>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function set<K extends keyof BillFormValues>(key: K, value: BillFormValues[K]) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  const preview = validateBillForm(values).value;
  /** The last installment can differ from the others by the rounding remainder. */
  const lastAmount =
    preview && preview.totalInstallments !== null && preview.totalAmountCentavos !== null
      ? installmentAmount(preview, preview.totalInstallments)
      : null;

  async function submit() {
    const result = validateBillForm(values);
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

  const isInstallment = values.kind === 'installment';

  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, gap: 12 }}
      keyboardShouldPersistTaps="handled"
    >
      {initial ? null : (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Chip
            label={t('Recurring bill')}
            selected={!isInstallment}
            onPress={() => set('kind', 'recurring')}
          />
          <Chip
            label={t('Installment')}
            selected={isInstallment}
            onPress={() => set('kind', 'installment')}
          />
        </View>
      )}
      <Input
        label={isInstallment ? 'Name (e.g. Shopee PayLater)' : 'Name (e.g. WiFi)'}
        value={values.name}
        onChangeText={(t) => set('name', t)}
        error={errors.name}
      />
      {isInstallment ? (
        <>
          <Input
            label="Total amount (₱)"
            value={values.totalAmountText}
            onChangeText={(t) => set('totalAmountText', t)}
            error={errors.totalAmount}
            keyboardType="decimal-pad"
          />
          <Input
            label="Number of months"
            value={values.installmentsText}
            onChangeText={(t) => set('installmentsText', t)}
            error={errors.installments}
            keyboardType="number-pad"
          />
          {preview && lastAmount !== null ? (
            <Text style={{ color: colors.muted }}>
              Monthly: {formatPHP(preview.amountCentavos)}
              {lastAmount !== preview.amountCentavos ? `, last month ${formatPHP(lastAmount)}` : ''}
            </Text>
          ) : null}
        </>
      ) : (
        <Input
          label="Monthly amount (₱)"
          value={values.amountText}
          onChangeText={(t) => set('amountText', t)}
          error={errors.amount}
          keyboardType="decimal-pad"
        />
      )}
      <Input
        label="Due day of month (1-31)"
        value={values.dueDayText}
        onChangeText={(t) => set('dueDayText', t)}
        error={errors.dueDay}
        keyboardType="number-pad"
      />
      <DateField
        label={isInstallment ? 'First installment month' : 'Starts'}
        value={values.startDate}
        onChange={(t) => set('startDate', t)}
        error={errors.startDate}
      />
      <Input
        label="Remind me this many days before (0 = only on the due date)"
        value={values.remindDaysText}
        onChangeText={(t) => set('remindDaysText', t)}
        error={errors.remindDays}
        keyboardType="number-pad"
      />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text>Active (inactive bills get no reminders)</Text>
        <Switch value={values.active} onValueChange={(v) => set('active', v)} />
      </View>
      {submitError ? <Text style={{ color: colors.danger }}>{submitError}</Text> : null}
      <Button title={submitLabel} onPress={submit} loading={busy} />
    </ScrollView>
  );
}
