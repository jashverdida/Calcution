/**
 * Supabase queries for bills and payments. Rows are snake_case; the app uses camelCase.
 * @module features/bills/api/bills-api
 */
import { supabase } from '@/lib/supabase';
import type { Bill, BillInput, BillKind, BillPayment } from '../types';

interface BillRow {
  id: string;
  family_id: string;
  name: string;
  kind: BillKind;
  amount_centavos: number;
  total_amount_centavos: number | null;
  due_day: number;
  start_date: string;
  total_installments: number | null;
  remind_days_before: number;
  active: boolean;
}

interface PaymentRow {
  id: string;
  bill_id: string;
  period: string;
  amount_centavos: number;
  paid_at: string;
  paid_by: string;
  household_entry_id: string;
}

const BILL_COLUMNS =
  'id, family_id, name, kind, amount_centavos, total_amount_centavos, due_day, start_date, total_installments, remind_days_before, active';
const PAYMENT_COLUMNS =
  'id, bill_id, period, amount_centavos, paid_at, paid_by, household_entry_id';

function toBill(r: BillRow): Bill {
  return {
    id: r.id,
    familyId: r.family_id,
    name: r.name,
    kind: r.kind,
    amountCentavos: r.amount_centavos,
    totalAmountCentavos: r.total_amount_centavos,
    dueDay: r.due_day,
    startDate: r.start_date,
    totalInstallments: r.total_installments,
    remindDaysBefore: r.remind_days_before,
    active: r.active,
  };
}

function toPayment(r: PaymentRow): BillPayment {
  return {
    id: r.id,
    billId: r.bill_id,
    period: r.period,
    amountCentavos: r.amount_centavos,
    paidAt: r.paid_at,
    paidBy: r.paid_by,
    householdEntryId: r.household_entry_id,
  };
}

/** Loads the family's bills (RLS scopes it), oldest first. @throws With the server message. */
export async function listBills(): Promise<Bill[]> {
  const { data, error } = await supabase
    .from('bills')
    .select(BILL_COLUMNS)
    .order('created_at', { ascending: true })
    .returns<BillRow[]>();
  if (error) throw new Error(error.message);
  return (data ?? []).map(toBill);
}

/** Loads all recorded payments of the family's bills. @throws With the server message. */
export async function listPayments(): Promise<BillPayment[]> {
  const { data, error } = await supabase
    .from('bill_payments')
    .select(PAYMENT_COLUMNS)
    .order('period', { ascending: true })
    .returns<PaymentRow[]>();
  if (error) throw new Error(error.message);
  return (data ?? []).map(toPayment);
}

/**
 * Creates a bill. The id is generated on the client; retrying with the same id is harmless.
 *
 * @param params.id - Client-generated UUID.
 * @param params.familyId - The caller's family.
 * @param params.input - Validated bill data.
 */
export async function createBill(params: {
  id: string;
  familyId: string;
  input: BillInput;
}): Promise<void> {
  const { id, familyId, input } = params;
  const { error } = await supabase.from('bills').upsert(
    {
      id,
      family_id: familyId,
      name: input.name,
      kind: input.kind,
      amount_centavos: input.amountCentavos,
      total_amount_centavos: input.totalAmountCentavos,
      due_day: input.dueDay,
      start_date: input.startDate,
      total_installments: input.totalInstallments,
      remind_days_before: input.remindDaysBefore,
      active: input.active,
    },
    { onConflict: 'id', ignoreDuplicates: true },
  );
  if (error) throw new Error(error.message);
}

/** Updates a bill (its kind cannot change). @throws If nothing was updated or on a server error. */
export async function updateBill(id: string, input: BillInput): Promise<void> {
  const { data, error } = await supabase
    .from('bills')
    .update({
      name: input.name,
      amount_centavos: input.amountCentavos,
      total_amount_centavos: input.totalAmountCentavos,
      due_day: input.dueDay,
      start_date: input.startDate,
      total_installments: input.totalInstallments,
      remind_days_before: input.remindDaysBefore,
      active: input.active,
    })
    .eq('id', id)
    .select('id');
  if (error) throw new Error(error.message);
  if (!data || data.length === 0) throw new Error('Could not update this bill');
}

/** Soft-deletes a bill via RPC (admin only). */
export async function deleteBill(id: string): Promise<void> {
  const { error } = await supabase.rpc('delete_bill', { p_id: id });
  if (error) throw new Error(error.message);
}

/**
 * Marks a period paid and creates the matching household expense, atomically on the server
 * (`mark_bill_paid`). Idempotent per bill + period. Both ids are generated on the client.
 *
 * @param params.billId - The bill.
 * @param params.period - Month paid, `YYYY-MM`.
 * @param params.amountCentavos - Amount actually paid (may differ from the planned amount).
 * @param params.paymentId - Client-generated UUID for the payment.
 * @param params.entryId - Client-generated UUID for the household entry.
 * @param params.paidAt - When it was actually paid (ISO); may be earlier than now if recorded offline.
 */
export async function markBillPaid(params: {
  billId: string;
  period: string;
  amountCentavos: number;
  paymentId: string;
  entryId: string;
  paidAt: string;
}): Promise<void> {
  const { error } = await supabase.rpc('mark_bill_paid', {
    p_bill_id: params.billId,
    p_period: params.period,
    p_amount_centavos: params.amountCentavos,
    p_payment_id: params.paymentId,
    p_entry_id: params.entryId,
    p_paid_at: params.paidAt,
  });
  if (error) throw new Error(error.message);
}

/** Undoes a payment, removing its household expense too (`unmark_bill_paid`). */
export async function unmarkBillPaid(paymentId: string): Promise<void> {
  const { error } = await supabase.rpc('unmark_bill_paid', { p_payment_id: paymentId });
  if (error) throw new Error(error.message);
}
