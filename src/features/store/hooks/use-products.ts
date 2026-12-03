/**
 * Products and restocking.
 * @module features/store/hooks/use-products
 */
import { useCallback } from 'react';
import { useFamily } from '@/features/family';
import { newId } from '@/lib/ids';
import {
  archiveProduct,
  createProduct,
  listProducts,
  logRestock,
  updateProduct,
} from '../api/store-api';
import type { Product, ProductInput } from '../types';
import { useLoader } from './use-loader';

const NONE: Product[] = [];

/**
 * Loads products and exposes add/edit/archive/restock actions. Actions reload the list and throw
 * on failure so screens can show the message.
 */
export function useProducts() {
  const { profile } = useFamily();
  const { data, loading, error, reload } = useLoader(listProducts, NONE);

  const addProduct = useCallback(
    async (input: ProductInput) => {
      if (!profile) throw new Error('Not signed in to a family');
      await createProduct({ id: newId(), familyId: profile.familyId, input });
      await reload();
    },
    [profile, reload],
  );
  const editProduct = useCallback(
    async (id: string, input: ProductInput) => {
      await updateProduct(id, input);
      await reload();
    },
    [reload],
  );
  const removeProduct = useCallback(
    async (id: string) => {
      await archiveProduct(id);
      await reload();
    },
    [reload],
  );
  const restock = useCallback(
    async (productId: string, qty: number, unitCostCentavos: number, updateCost: boolean) => {
      await logRestock({ id: newId(), productId, qty, unitCostCentavos, updateCost });
      await reload();
    },
    [reload],
  );

  return {
    products: data,
    loading,
    error,
    reload,
    addProduct,
    editProduct,
    removeProduct,
    restock,
  };
}
