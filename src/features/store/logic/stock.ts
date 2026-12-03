/**
 * Stock helpers: status labels and warnings. Selling more than the count is allowed (counts are
 * often out of date), so these only warn.
 * @module features/store/logic/stock
 */
import type { Product } from '../types';

/** `out`: none left (or negative). `low`: at or below the threshold. `ok`: fine. */
export type StockStatus = 'out' | 'low' | 'ok';

/**
 * Stock status of a product. A threshold of 0 means "no low-stock alert".
 *
 * @example stockStatus({ stockQty: 3, lowStockThreshold: 5 }) // 'low'
 */
export function stockStatus(product: Pick<Product, 'stockQty' | 'lowStockThreshold'>): StockStatus {
  if (product.stockQty <= 0) return 'out';
  if (product.lowStockThreshold > 0 && product.stockQty <= product.lowStockThreshold) return 'low';
  return 'ok';
}

/**
 * A warning to show when a sale would take more than what is on hand, otherwise `null`.
 *
 * @param product - The product being sold.
 * @param qty - Pieces about to be sold.
 */
export function oversellWarning(
  product: Pick<Product, 'name' | 'stockQty'>,
  qty: number,
): string | null {
  if (qty <= product.stockQty) return null;
  return product.stockQty <= 0
    ? `${product.name} shows no stock left.`
    : `${product.name} shows only ${product.stockQty} left.`;
}

/** Products that need restocking (out or low), emptiest first. */
export function lowStockProducts(products: readonly Product[]): Product[] {
  return products
    .filter((p) => stockStatus(p) !== 'ok')
    .sort((a, b) => a.stockQty - b.stockQty || a.name.localeCompare(b.name));
}
