/**
 * Store expenses (rent, electricity, supplies...).
 * @module features/store/hooks/use-store-expenses
 */
import { useCallback } from 'react';
import { useFamily } from '@/features/family';
import { newId } from '@/lib/ids';
import {
  createStoreExpense,
  deleteStoreExpense,
  listStoreExpenses,
  updateStoreExpense,
} from '../api/store-api';
import type { StoreExpense, StoreExpenseInput } from '../types';
import { useLoader } from './use-loader';

const NONE: StoreExpense[] = [];
const ALL = () => listStoreExpenses();

/** Loads store expenses and exposes `add`, `edit` and `remove` (reload after each; throw on failure). */
export function useStoreExpenses() {
  const { profile } = useFamily();
  const { data, loading, error, reload } = useLoader(ALL, NONE);

  const add = useCallback(
    async (input: StoreExpenseInput) => {
      if (!profile) throw new Error('Not signed in to a family');
      await createStoreExpense({ id: newId(), familyId: profile.familyId, input });
      await reload();
    },
    [profile, reload],
  );
  const edit = useCallback(
    async (id: string, input: StoreExpenseInput) => {
      await updateStoreExpense(id, input);
      await reload();
    },
    [reload],
  );
  const remove = useCallback(
    async (id: string) => {
      await deleteStoreExpense(id);
      await reload();
    },
    [reload],
  );

  return { expenses: data, loading, error, reload, add, edit, remove };
}
