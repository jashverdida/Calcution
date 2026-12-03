/**
 * Selling (cash or utang) and recent sales.
 * @module features/store/hooks/use-sales
 */
import { useCallback } from 'react';
import { newId } from '@/lib/ids';
import { listSales, logSale, voidSale } from '../api/store-api';
import type { Sale } from '../types';
import { useLoader } from './use-loader';

const NONE: Sale[] = [];
/** Stable loader (a new function each render would reload forever). */
const RECENT = () => listSales(undefined, 300);

/**
 * Loads recent sales and exposes `sell` and `undo`.
 *
 * `sell(productId, qty, customerId?)` records the sale and returns its id (use it for Undo).
 * `undo(saleId)` voids the sale, restoring stock and removing any utang charge.
 * Both throw on failure.
 */
export function useSales() {
  const { data, loading, error, reload } = useLoader(RECENT, NONE);

  const sell = useCallback(
    async (productId: string, qty: number, customerId?: string): Promise<string> => {
      const id = newId();
      await logSale({
        id,
        productId,
        qty,
        customerId,
        creditId: customerId ? newId() : undefined,
      });
      await reload();
      return id;
    },
    [reload],
  );

  const undo = useCallback(
    async (saleId: string) => {
      await voidSale(saleId);
      await reload();
    },
    [reload],
  );

  return { sales: data, loading, error, reload, sell, undo };
}
