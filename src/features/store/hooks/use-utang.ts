/**
 * Customers on credit and their payments. Works offline: changes are queued and shown at once.
 * @module features/store/hooks/use-utang
 */
import { useCallback } from 'react';
import { useFamily } from '@/features/family';
import { newId } from '@/lib/ids';
import { useOfflineResource, useSync } from '@/lib/offline';
import { listCreditEntries, listCustomers } from '../api/store-api';
import { applyUtangOps, type UtangData } from '../logic/apply-ops';
import {
  archiveCustomerOp,
  createChargeOp,
  createCustomerOp,
  createPaymentOp,
  voidChargeOp,
  voidPaymentOp,
} from '../ops';

const NONE: UtangData = { customers: [], entries: [] };
const TABLES = ['customers', 'credit_entries'] as const;

async function loadAll(): Promise<UtangData> {
  const [customers, entries] = await Promise.all([listCustomers(), listCreditEntries()]);
  return { customers, entries };
}

/**
 * @returns `customers` and `entries` (utang sales, payments; including unsynced ones), `loading`,
 * `error`, `stale`, `reload()`, and `addCustomer`, `removeCustomer`, `addCharge`, `undoCharge`,
 * `pay`, `undoPayment`.
 * Actions return once the change is saved on the phone.
 */
export function useUtang() {
  const { profile } = useFamily();
  const { enqueue } = useSync();
  const { data, loading, error, stale, reload } = useOfflineResource({
    key: 'utang',
    tables: TABLES,
    fetcher: loadAll,
    initial: NONE,
    overlay: applyUtangOps,
  });

  const addCustomer = useCallback(
    async (name: string, note: string | null = null) => {
      if (!profile) throw new Error('Not signed in to a family');
      const id = newId();
      await enqueue(createCustomerOp({ id, familyId: profile.familyId, name, note }));
      return id;
    },
    [profile, enqueue],
  );

  const removeCustomer = useCallback(
    async (id: string) => {
      const customer = data.customers.find((c) => c.id === id);
      await enqueue(archiveCustomerOp(id, customer?.name ?? 'customer'));
    },
    [data.customers, enqueue],
  );

  const pay = useCallback(
    async (customerId: string, amountCentavos: number) => {
      const customer = data.customers.find((c) => c.id === customerId);
      await enqueue(
        createPaymentOp({
          id: newId(),
          customerId,
          customerName: customer?.name ?? 'customer',
          amountCentavos,
          occurredAt: new Date().toISOString(),
        }),
      );
    },
    [data.customers, enqueue],
  );

  const addCharge = useCallback(
    async (customerId: string, amountCentavos: number, name?: string) => {
      const customerName = name ?? data.customers.find((c) => c.id === customerId)?.name;
      await enqueue(
        createChargeOp({
          id: newId(),
          customerId,
          customerName: customerName ?? 'customer',
          amountCentavos,
          occurredAt: new Date().toISOString(),
        }),
      );
    },
    [data.customers, enqueue],
  );

  const undoCharge = useCallback(
    async (entryId: string) => {
      const entry = data.entries.find((e) => e.id === entryId);
      if (!entry) throw new Error('Utang not found');
      const customer = data.customers.find((c) => c.id === entry.customerId);
      await enqueue(
        voidChargeOp({
          id: entryId,
          customerId: entry.customerId,
          customerName: customer?.name ?? 'customer',
        }),
      );
    },
    [data, enqueue],
  );

  const undoPayment = useCallback(
    async (entryId: string) => {
      const entry = data.entries.find((e) => e.id === entryId);
      if (!entry) throw new Error('Payment not found');
      const customer = data.customers.find((c) => c.id === entry.customerId);
      await enqueue(
        voidPaymentOp({
          id: entryId,
          customerId: entry.customerId,
          customerName: customer?.name ?? 'customer',
        }),
      );
    },
    [data, enqueue],
  );

  return {
    customers: data.customers,
    entries: data.entries,
    loading,
    error,
    stale,
    reload,
    addCustomer,
    removeCustomer,
    addCharge,
    undoCharge,
    pay,
    undoPayment,
  };
}
