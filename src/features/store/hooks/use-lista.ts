/**
 * The grocery list (lista) and its shopping budget. Works offline.
 * The budget is a note for the current shopping trip, so it stays on this phone only.
 * @module features/store/hooks/use-lista
 */
import { useCallback, useEffect, useState } from 'react';
import { useFamily } from '@/features/family';
import { newId } from '@/lib/ids';
import { useOfflineResource, useSync } from '@/lib/offline';
import { listShoppingItems } from '../api/store-api';
import { applyListaOps } from '../logic/apply-ops';
import { restockableItems } from '../logic/lista';
import { rememberName } from '../logic/suggestions';
import { createListaOp, createRestockOp, deleteListaOp, updateListaOp } from '../ops';
import type { Product, ShoppingItem, ShoppingItemInput } from '../types';

const NONE: ShoppingItem[] = [];
const TABLES = ['shopping_items'] as const;
const BUDGET_KEY = 'lista:budget';
const NAMES_KEY = 'lista:names';

/**
 * @returns `items`, `loading`, `error`, `reload()`, `budgetCentavos` and `setBudget`, plus
 * `remembered` (names added before on this phone), `addItem`, `saveItem`, `removeItem` and `restockChecked`. Actions return once the change is
 * saved on the phone.
 */
export function useLista() {
  const { profile } = useFamily();
  const { enqueue, store } = useSync();
  const { data, loading, error, reload } = useOfflineResource({
    key: 'shopping_items',
    tables: TABLES,
    fetcher: listShoppingItems,
    initial: NONE,
    overlay: applyListaOps,
  });
  const [budgetCentavos, setBudgetState] = useState<number | null>(null);

  useEffect(() => {
    void store?.getJson<number>(BUDGET_KEY).then(setBudgetState);
  }, [store]);

  const setBudget = useCallback(
    async (centavos: number | null) => {
      setBudgetState(centavos);
      await store?.setJson(BUDGET_KEY, centavos);
    },
    [store],
  );

  const [remembered, setRemembered] = useState<string[]>([]);

  useEffect(() => {
    // Re-read when the list changes: another screen may have added a new name.
    void store?.getJson<string[]>(NAMES_KEY).then((names) => setRemembered(names ?? []));
  }, [store, data]);

  const addItem = useCallback(
    async (input: ShoppingItemInput) => {
      if (!profile) throw new Error('Not signed in to a family');
      const names = (await store?.getJson<string[]>(NAMES_KEY)) ?? [];
      await store?.setJson(NAMES_KEY, rememberName(names, input.name));
      await enqueue(createListaOp(profile.familyId, { ...input, id: newId(), checked: false }));
    },
    [profile, enqueue, store],
  );

  const saveItem = useCallback(
    async (item: ShoppingItem) => {
      await enqueue(updateListaOp(item));
    },
    [enqueue],
  );

  const removeItem = useCallback(
    async (item: ShoppingItem) => {
      await enqueue(deleteListaOp(item.id, item.name));
    },
    [enqueue],
  );

  /**
   * Saves every ticked, priced product item as a restock and takes it off the lista. The restock
   * reuses the item's id, so doing this on two phones cannot add the stock twice.
   */
  const restockChecked = useCallback(
    async (products: readonly Product[]) => {
      const names = new Map(products.map((p) => [p.id, p.name]));
      for (const item of restockableItems(data, new Set(names.keys()))) {
        await enqueue(
          createRestockOp({
            id: item.id,
            productId: item.productId,
            productName: names.get(item.productId) ?? item.name,
            qty: item.qty,
            unitCostCentavos: item.unitPriceCentavos,
            updateCost: true,
            restockedAt: new Date().toISOString(),
          }),
        );
        await enqueue(deleteListaOp(item.id, item.name));
      }
    },
    [data, enqueue],
  );

  return {
    items: data,
    loading,
    error,
    reload,
    budgetCentavos,
    setBudget,
    remembered,
    addItem,
    saveItem,
    removeItem,
    restockChecked,
  };
}
