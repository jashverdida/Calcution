/**
 * Math and validation for the grocery list (lista). Pure; money is integer centavos.
 * @module features/store/logic/lista
 */
import { pesosToCentavos } from '@/lib/money';
import type { ShoppingItem, ShoppingItemInput } from '../types';

/** Totals shown above the lista. */
export interface ListaTotals {
  /** Everything on the list. */
  allCentavos: number;
  /** Only what is ticked (in the cart). */
  cartCentavos: number;
  /** Budget minus the cart (negative when over), or `null` without a budget. */
  leftCentavos: number | null;
}

/**
 * Adds up the lista.
 *
 * @param items - The lista.
 * @param budgetCentavos - Money brought for shopping, or `null`.
 * @example listaTotals([{ qty: 2, unitPriceCentavos: 500, checked: true }], 3000).leftCentavos // 2000
 */
export function listaTotals(
  items: readonly Pick<ShoppingItem, 'qty' | 'unitPriceCentavos' | 'checked'>[],
  budgetCentavos: number | null,
): ListaTotals {
  let allCentavos = 0;
  let cartCentavos = 0;
  for (const item of items) {
    const line = item.qty * item.unitPriceCentavos;
    allCentavos += line;
    if (item.checked) cartCentavos += line;
  }
  return {
    allCentavos,
    cartCentavos,
    leftCentavos: budgetCentavos === null ? null : budgetCentavos - cartCentavos,
  };
}

/**
 * Ticked items that can be saved as restocks: linked to a product that still exists, with a price.
 * Items without a price are left out so a restock never records a ₱0 cost by accident.
 *
 * @param items - The lista.
 * @param productIds - Ids of current products.
 */
export function restockableItems(
  items: readonly ShoppingItem[],
  productIds: ReadonlySet<string>,
): (ShoppingItem & { productId: string })[] {
  return items.filter(
    (i): i is ShoppingItem & { productId: string } =>
      i.checked && i.unitPriceCentavos > 0 && i.productId !== null && productIds.has(i.productId),
  );
}

/** Result of {@link validateListaForm}. */
export interface ListaFormResult {
  valid: boolean;
  errors: { name?: string; qty?: string; price?: string };
  value?: ShoppingItemInput;
}

/**
 * Checks the lista item form. An empty price is allowed and stored as 0 ("not known yet").
 *
 * @param form - Raw text from the form plus the linked product.
 */
export function validateListaForm(form: {
  name: string;
  qtyText: string;
  priceText: string;
  productId: string | null;
}): ListaFormResult {
  const errors: ListaFormResult['errors'] = {};
  const name = form.name.trim();
  if (!name) errors.name = 'Enter what to buy';
  const qtyText = form.qtyText.trim();
  const qty = /^\d{1,6}$/.test(qtyText) ? Number(qtyText) : 0;
  if (qty < 1) errors.qty = 'Enter a whole number, 1 or more';
  const price = form.priceText.trim() ? pesosToCentavos(form.priceText) : 0;
  if (price === null) errors.price = 'Enter a price like 12.50, or leave it empty';
  if (Object.keys(errors).length > 0 || price === null) return { valid: false, errors };
  return {
    valid: true,
    errors,
    value: { name, qty, unitPriceCentavos: price, productId: form.productId },
  };
}

/**
 * Shopping order: what is still to buy first, then what is in the cart. Keeps the added order
 * within each group.
 *
 * @param items - The lista.
 */
export function sortForShopping<T extends Pick<ShoppingItem, 'checked'>>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => Number(a.checked) - Number(b.checked));
}
