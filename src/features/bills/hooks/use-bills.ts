/**
 * Hook that loads bills and payments and exposes create/edit/delete/pay actions.
 * Works offline: it shows the saved copy, and changes are queued and sent when possible.
 * @module features/bills/hooks/use-bills
 */
import { useCallback } from 'react';
import { useFamily } from '@/features/family';
import { newId } from '@/lib/ids';
import { ensureNotificationPermission } from '@/lib/notifications';
import { useOfflineResource, useSync } from '@/lib/offline';
import { listBills, listPayments } from '../api/bills-api';
import { applyBillOps, type BillsData } from '../logic/apply-ops';
import { createBillOp, deleteBillOp, payBillOp, unpayBillOp, updateBillOp } from '../ops';
import type { BillInput } from '../types';

const NONE: BillsData = { bills: [], payments: [] };
const TABLES = ['bills', 'bill_payments'] as const;

async function loadBills(): Promise<BillsData> {
  const [bills, payments] = await Promise.all([listBills(), listPayments()]);
  return { bills, payments };
}

/**
 * @returns `bills` and `payments` (including changes not yet synced), `loading`, `loaded`,
 * `error`, `stale`, `reload()`, and the actions `addBill`, `editBill`, `removeBill`, `pay` and
 * `undoPayment`. Actions return once the change is saved on the phone; the server is updated in
 * the background. Local reminders follow the data automatically (see `ReminderSync`).
 */
export function useBills() {
  const { profile } = useFamily();
  const { enqueue } = useSync();
  const { data, loading, loaded, error, stale, reload } = useOfflineResource({
    key: 'bills',
    tables: TABLES,
    fetcher: loadBills,
    initial: NONE,
    overlay: applyBillOps,
  });

  const addBill = useCallback(
    async (input: BillInput) => {
      if (!profile) throw new Error('Not signed in to a family');
      await enqueue(createBillOp({ id: newId(), familyId: profile.familyId, input }));
      await ensureNotificationPermission();
    },
    [profile, enqueue],
  );

  const editBill = useCallback(
    async (id: string, input: BillInput) => {
      await enqueue(updateBillOp(id, input));
    },
    [enqueue],
  );

  const removeBill = useCallback(
    async (id: string) => {
      const bill = data.bills.find((b) => b.id === id);
      await enqueue(deleteBillOp(id, bill?.name ?? 'bill'));
    },
    [data.bills, enqueue],
  );

  const pay = useCallback(
    async (billId: string, period: string, amountCentavos: number) => {
      const bill = data.bills.find((b) => b.id === billId);
      if (!bill || !profile) throw new Error('Bill not found');
      await enqueue(
        payBillOp({
          billId,
          billName: bill.name,
          period,
          amountCentavos,
          paymentId: newId(),
          entryId: newId(),
          paidAt: new Date().toISOString(),
          familyId: profile.familyId,
          userId: profile.id,
        }),
      );
    },
    [data.bills, profile, enqueue],
  );

  const undoPayment = useCallback(
    async (paymentId: string) => {
      const payment = data.payments.find((p) => p.id === paymentId);
      if (!payment) throw new Error('Payment not found');
      const bill = data.bills.find((b) => b.id === payment.billId);
      await enqueue(
        unpayBillOp({
          paymentId,
          entryId: payment.householdEntryId,
          billId: payment.billId,
          label: `${bill?.name ?? 'bill'} ${payment.period}`,
        }),
      );
    },
    [data, enqueue],
  );

  return {
    bills: data.bills,
    payments: data.payments,
    loading,
    loaded,
    error,
    stale,
    reload,
    addBill,
    editBill,
    removeBill,
    pay,
    undoPayment,
  };
}
