/**
 * Store expenses (rent, electricity, supplies...). Works offline: changes are queued.
 * @module features/store/hooks/use-store-expenses
 */
import { useCallback } from 'react';
import { useFamily } from '@/features/family';
import { newId } from '@/lib/ids';
import { formatPHP } from '@/lib/money';
import { useOfflineResource, useSync } from '@/lib/offline';
import { listStoreExpenses } from '../api/store-api';
import { applyExpenseOps } from '../logic/apply-ops';
import { createExpenseOp, deleteExpenseOp, updateExpenseOp } from '../ops';
import type { StoreExpense, StoreExpenseInput } from '../types';

const NONE: StoreExpense[] = [];
const TABLES = ['store_expenses'] as const;
const ALL = () => listStoreExpenses();

/**
 * @returns `expenses` (newest first, including unsynced), `loading`, `error`, `stale`,
 * `reload()`, and `add`, `edit`, `remove`. Actions return once the change is saved on the phone.
 */
export function useStoreExpenses() {
  const { profile } = useFamily();
  const { enqueue } = useSync();
  const { data, loading, error, stale, reload } = useOfflineResource({
    key: 'store_expenses',
    tables: TABLES,
    fetcher: ALL,
    initial: NONE,
    overlay: applyExpenseOps,
  });

  const add = useCallback(
    async (input: StoreExpenseInput) => {
      if (!profile) throw new Error('Not signed in to a family');
      await enqueue(createExpenseOp({ id: newId(), familyId: profile.familyId, input }));
    },
    [profile, enqueue],
  );
  const edit = useCallback(
    async (id: string, input: StoreExpenseInput) => {
      await enqueue(updateExpenseOp(id, input));
    },
    [enqueue],
  );
  const remove = useCallback(
    async (id: string) => {
      const expense = data.find((e) => e.id === id);
      await enqueue(
        deleteExpenseOp(
          id,
          expense ? `${formatPHP(expense.amountCentavos)} (${expense.category})` : 'expense',
        ),
      );
    },
    [data, enqueue],
  );

  return { expenses: data, loading, error, stale, reload, add, edit, remove };
}
