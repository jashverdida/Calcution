/**
 * Customers on credit and their payments.
 * @module features/store/hooks/use-utang
 */
import { useCallback } from 'react';
import { useFamily } from '@/features/family';
import { newId } from '@/lib/ids';
import {
  archiveCustomer,
  createCustomer,
  listCreditEntries,
  listCustomers,
  recordCreditPayment,
  voidCreditPayment,
} from '../api/store-api';
import type { CreditEntry, Customer } from '../types';
import { useLoader } from './use-loader';

const NONE: { customers: Customer[]; entries: CreditEntry[] } = { customers: [], entries: [] };

async function loadAll() {
  const [customers, entries] = await Promise.all([listCustomers(), listCreditEntries()]);
  return { customers, entries };
}

/**
 * Loads customers and credit entries and exposes `addCustomer`, `removeCustomer`, `pay` and
 * `undoPayment`. Actions reload and throw on failure.
 */
export function useUtang() {
  const { profile } = useFamily();
  const { data, loading, error, reload } = useLoader(loadAll, NONE);

  const addCustomer = useCallback(
    async (name: string, note: string | null = null) => {
      if (!profile) throw new Error('Not signed in to a family');
      const id = newId();
      await createCustomer({ id, familyId: profile.familyId, name, note });
      await reload();
      return id;
    },
    [profile, reload],
  );
  const removeCustomer = useCallback(
    async (id: string) => {
      await archiveCustomer(id);
      await reload();
    },
    [reload],
  );
  const pay = useCallback(
    async (customerId: string, amountCentavos: number) => {
      await recordCreditPayment({ id: newId(), customerId, amountCentavos });
      await reload();
    },
    [reload],
  );
  const undoPayment = useCallback(
    async (entryId: string) => {
      await voidCreditPayment(entryId);
      await reload();
    },
    [reload],
  );

  return {
    customers: data.customers,
    entries: data.entries,
    loading,
    error,
    reload,
    addCustomer,
    removeCustomer,
    pay,
    undoPayment,
  };
}
