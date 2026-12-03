/**
 * Hook that loads bills and payments and exposes create/edit/delete/pay actions.
 * @module features/bills/hooks/use-bills
 */
import { useCallback, useEffect, useState } from 'react';
import { useFamily } from '@/features/family';
import { newId } from '@/lib/ids';
import { ensureNotificationPermission } from '@/lib/notifications';
import {
  createBill,
  deleteBill,
  listBills,
  listPayments,
  markBillPaid,
  unmarkBillPaid,
  updateBill,
} from '../api/bills-api';
import { rescheduleAllReminders } from '../reminder-sync';
import type { Bill, BillInput, BillPayment } from '../types';

/**
 * Loads bills and payments on mount. Every mutation reloads the data and reschedules all local
 * reminders, so notifications always match what is on screen.
 *
 * @returns `bills`, `payments`, `loading`, `error`, `reload()` and the actions `addBill`,
 * `editBill`, `removeBill`, `pay` and `undoPayment`. Actions throw on failure so screens can show
 * the message.
 */
export function useBills() {
  const { profile } = useFamily();
  const [bills, setBills] = useState<Bill[]>([]);
  const [payments, setPayments] = useState<BillPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const [b, p] = await Promise.all([listBills(), listPayments()]);
      setBills(b);
      setPayments(p);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load bills');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Fetch-on-mount: state is set only after the awaited request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reload();
  }, [reload]);

  /** Reload, then rebuild reminders. A reminder failure must not fail the user's action. */
  const refreshAll = useCallback(async () => {
    await reload();
    try {
      await rescheduleAllReminders();
    } catch {
      // Reminders are rebuilt again on the next app start.
    }
  }, [reload]);

  const addBill = useCallback(
    async (input: BillInput) => {
      if (!profile) throw new Error('Not signed in to a family');
      await createBill({ id: newId(), familyId: profile.familyId, input });
      await ensureNotificationPermission();
      await refreshAll();
    },
    [profile, refreshAll],
  );

  const editBill = useCallback(
    async (id: string, input: BillInput) => {
      await updateBill(id, input);
      await refreshAll();
    },
    [refreshAll],
  );

  const removeBill = useCallback(
    async (id: string) => {
      await deleteBill(id);
      await refreshAll();
    },
    [refreshAll],
  );

  const pay = useCallback(
    async (billId: string, period: string, amountCentavos: number) => {
      await markBillPaid({
        billId,
        period,
        amountCentavos,
        paymentId: newId(),
        entryId: newId(),
      });
      await refreshAll();
    },
    [refreshAll],
  );

  const undoPayment = useCallback(
    async (paymentId: string) => {
      await unmarkBillPaid(paymentId);
      await refreshAll();
    },
    [refreshAll],
  );

  return {
    bills,
    payments,
    loading,
    error,
    reload,
    addBill,
    editBill,
    removeBill,
    pay,
    undoPayment,
  };
}
