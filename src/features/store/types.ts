/**
 * Types for the Store (sari-sari) feature. Money is integer centavos; quantities are whole pieces.
 * @module features/store/types
 */

/** A product on sale. Mirrors `products`. */
export interface Product {
  id: string;
  familyId: string;
  name: string;
  /** Puhunan: what one piece costs the store. */
  unitCostCentavos: number;
  unitPriceCentavos: number;
  /** Pieces on hand. Can be negative if sales were logged before restocking. */
  stockQty: number;
  /** Stock at or below this (when above 0) counts as low. */
  lowStockThreshold: number;
}

/** A sale. Price and cost are snapshots from the moment of sale. Mirrors `sales`. */
export interface Sale {
  id: string;
  productId: string;
  qty: number;
  unitPriceCentavos: number;
  unitCostCentavos: number;
  soldAt: string;
  soldBy: string;
  /** Set when sold on credit (utang). */
  customerId: string | null;
}

/** Stock added to a product. Mirrors `restocks`. */
export interface Restock {
  id: string;
  productId: string;
  qty: number;
  unitCostCentavos: number;
  restockedAt: string;
}

/** A store running cost that is not product cost (rent, electricity...). Mirrors `store_expenses`. */
export interface StoreExpense {
  id: string;
  amountCentavos: number;
  category: string;
  note: string | null;
  occurredAt: string;
}

/** A customer who buys on credit. Mirrors `customers`. */
export interface Customer {
  id: string;
  name: string;
  note: string | null;
}

/** A utang movement: `charge` increases what the customer owes, `payment` decreases it. */
export interface CreditEntry {
  id: string;
  customerId: string;
  type: 'charge' | 'payment';
  amountCentavos: number;
  occurredAt: string;
  /** The sale that created this charge, if any. */
  saleId: string | null;
}

/** Validated data to create or update a product. */
export interface ProductInput {
  name: string;
  unitCostCentavos: number;
  unitPriceCentavos: number;
  stockQty: number;
  lowStockThreshold: number;
}

/** Validated data to create or update a store expense. */
export interface StoreExpenseInput {
  amountCentavos: number;
  category: string;
  note: string | null;
  occurredAt: Date;
}

/** A line on the grocery list (lista). Mirrors `shopping_items`. */
export interface ShoppingItem {
  id: string;
  name: string;
  qty: number;
  /** Estimated, then actual, price per piece. 0 means not known yet. */
  unitPriceCentavos: number;
  /** The store product this item restocks, if any. */
  productId: string | null;
  /** True once it is in the cart. */
  checked: boolean;
}

/** Validated data to create or update a lista item. */
export type ShoppingItemInput = Omit<ShoppingItem, 'id' | 'checked'>;

/** Granularity of the profit summary. */
export type PeriodKind = 'day' | 'week' | 'month';
