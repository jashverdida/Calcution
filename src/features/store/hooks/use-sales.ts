/**
 * Selling (cash or utang) and recent sales. Works offline: a sale is saved on the phone with the
 * price and cost shown at that moment, appears immediately, and is sent when possible.
 * @module features/store/hooks/use-sales
 */
import { useCallback } from 'react';
import { useFamily } from '@/features/family';
import { newId } from '@/lib/ids';
import { useOfflineResource, useSync } from '@/lib/offline';
import { listSales } from '../api/store-api';
import { applySaleOps } from '../logic/apply-ops';
import { createSaleOp, voidSaleOp } from '../ops';
import type { Product, Sale } from '../types';

const NONE: Sale[] = [];
const TABLES = ['sales'] as const;
/** Stable loader (a new function each render would reload forever). */
const RECENT = () => listSales(undefined, 300);

/**
 * @returns `sales` (newest first, including unsynced ones), `loading`, `error`, `stale`,
 * `reload()`, `sell` and `undo`.
 *
 * `sell(product, qty, customerId?)` records the sale (utang when `customerId` is given) and
 * returns its id for Undo. `undo(saleId)` voids it: stock comes back and any utang charge goes
 * away. An undo of a sale that was never sent cancels it completely.
 */
export function useSales() {
  const { profile } = useFamily();
  const { enqueue } = useSync();
  const { data, loading, error, stale, reload } = useOfflineResource({
    key: 'sales_recent',
    tables: TABLES,
    fetcher: RECENT,
    initial: NONE,
    overlay: applySaleOps,
  });

  const sell = useCallback(
    async (product: Product, qty: number, customerId?: string): Promise<string> => {
      if (!profile) throw new Error('Not signed in to a family');
      const id = newId();
      await enqueue(
        createSaleOp({
          id,
          productId: product.id,
          productName: product.name,
          qty,
          unitPriceCentavos: product.unitPriceCentavos,
          unitCostCentavos: product.unitCostCentavos,
          soldAt: new Date().toISOString(),
          soldBy: profile.id,
          customerId: customerId ?? null,
          creditId: customerId ? newId() : null,
        }),
      );
      return id;
    },
    [profile, enqueue],
  );

  const undo = useCallback(
    async (saleId: string, productName = 'item') => {
      const sale = data.find((s) => s.id === saleId);
      if (!sale) throw new Error('Sale not found');
      await enqueue(
        voidSaleOp({ id: saleId, productId: sale.productId, productName, qty: sale.qty }),
      );
    },
    [data, enqueue],
  );

  return { sales: data, loading, error, stale, reload, sell, undo };
}
