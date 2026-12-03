/**
 * Products and restocking. Works offline: changes are queued and shown immediately.
 * @module features/store/hooks/use-products
 */
import { useCallback } from 'react';
import { useFamily } from '@/features/family';
import { newId } from '@/lib/ids';
import { useOfflineResource, useSync } from '@/lib/offline';
import { listProducts } from '../api/store-api';
import { applyProductOps } from '../logic/apply-ops';
import {
  adjustStockOp,
  archiveProductOp,
  createProductOp,
  createRestockOp,
  updateProductOp,
} from '../ops';
import type { Product, ProductInput } from '../types';

const NONE: Product[] = [];
const TABLES = ['products'] as const;

/**
 * @returns `products` (stock and prices include changes not yet synced), `loading`, `error`,
 * `stale`, `reload()`, and `addProduct`, `editProduct`, `removeProduct`, `restock`. Actions
 * return once the change is saved on the phone; the server is updated in the background.
 * Editing a product's stock sends a +/- adjustment, so it cannot overwrite sales made elsewhere.
 */
export function useProducts() {
  const { profile } = useFamily();
  const { enqueue } = useSync();
  const { data, loading, error, stale, reload } = useOfflineResource({
    key: 'products',
    tables: TABLES,
    fetcher: listProducts,
    initial: NONE,
    overlay: applyProductOps,
  });

  const addProduct = useCallback(
    async (input: ProductInput) => {
      if (!profile) throw new Error('Not signed in to a family');
      await enqueue(createProductOp({ id: newId(), familyId: profile.familyId, input }));
    },
    [profile, enqueue],
  );

  const editProduct = useCallback(
    async (id: string, input: ProductInput) => {
      const current = data.find((p) => p.id === id);
      await enqueue(updateProductOp(id, input));
      const delta = current ? input.stockQty - current.stockQty : 0;
      if (current && delta !== 0) {
        await enqueue(
          adjustStockOp({ id: newId(), productId: id, productName: current.name, delta }),
        );
      }
    },
    [data, enqueue],
  );

  const removeProduct = useCallback(
    async (id: string) => {
      const product = data.find((p) => p.id === id);
      await enqueue(archiveProductOp(id, product?.name ?? 'product'));
    },
    [data, enqueue],
  );

  const restock = useCallback(
    async (productId: string, qty: number, unitCostCentavos: number, updateCost: boolean) => {
      const product = data.find((p) => p.id === productId);
      if (!product) throw new Error('Product not found');
      await enqueue(
        createRestockOp({
          id: newId(),
          productId,
          productName: product.name,
          qty,
          unitCostCentavos,
          updateCost,
          restockedAt: new Date().toISOString(),
        }),
      );
    },
    [data, enqueue],
  );

  return {
    products: data,
    loading,
    error,
    stale,
    reload,
    addProduct,
    editProduct,
    removeProduct,
    restock,
  };
}
