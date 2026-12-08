/**
 * Merges every store money movement into one dated archive. Pure.
 * @module features/store/logic/transactions
 */
import { toManilaDateString } from '@/lib/dates';
import type { CreditEntry, Restock, Sale, StoreExpense } from '../types';

/** What a transaction is. */
export type TransactionKind = 'sale' | 'charge' | 'payment' | 'expense' | 'restock';

/** One line of the archive. */
export interface Transaction {
  kind: TransactionKind;
  /** Id of the underlying sale, credit entry, expense or restock. */
  id: string;
  at: string;
  amountCentavos: number;
  /** Product, customer or expense category. */
  name: string;
  /** Pieces, for sales and restocks. */
  qty: number | null;
  /** True for a sale on credit (no cash received yet). */
  onUtang: boolean;
}

/** Transactions of one Manila calendar day. */
export interface TransactionDay {
  /** `YYYY-MM-DD`. */
  date: string;
  data: Transaction[];
}

/**
 * Builds the archive, newest first. Utang from a sale is not listed twice: it is the sale marked
 * `onUtang`. Hand-typed utang appears as `charge`.
 *
 * @param source - The records and id-to-name maps.
 * @param kind - Only this kind, or all when omitted.
 */
export function transactionsByDay(
  source: {
    sales: readonly Sale[];
    expenses: readonly StoreExpense[];
    entries: readonly CreditEntry[];
    restocks: readonly Restock[];
    productNames: ReadonlyMap<string, string>;
    customerNames: ReadonlyMap<string, string>;
  },
  kind?: TransactionKind,
): TransactionDay[] {
  const product = (id: string) => source.productNames.get(id) ?? 'Removed product';
  const all: Transaction[] = [
    ...source.sales.map((s) => ({
      kind: 'sale' as const,
      id: s.id,
      at: s.soldAt,
      amountCentavos: s.qty * s.unitPriceCentavos,
      name: product(s.productId),
      qty: s.qty,
      onUtang: s.customerId !== null,
    })),
    ...source.entries
      .filter((e) => e.type === 'payment' || e.saleId === null)
      .map((e) => ({
        kind: e.type,
        id: e.id,
        at: e.occurredAt,
        amountCentavos: e.amountCentavos,
        name: source.customerNames.get(e.customerId) ?? 'Customer',
        qty: null,
        onUtang: false,
      })),
    ...source.expenses.map((e) => ({
      kind: 'expense' as const,
      id: e.id,
      at: e.occurredAt,
      amountCentavos: e.amountCentavos,
      name: e.category,
      qty: null,
      onUtang: false,
    })),
    ...source.restocks.map((r) => ({
      kind: 'restock' as const,
      id: r.id,
      at: r.restockedAt,
      amountCentavos: r.qty * r.unitCostCentavos,
      name: product(r.productId),
      qty: r.qty,
      onUtang: false,
    })),
  ];
  const days = new Map<string, Transaction[]>();
  for (const t of all
    .filter((t) => !kind || t.kind === kind)
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))) {
    const date = toManilaDateString(t.at);
    days.set(date, [...(days.get(date) ?? []), t]);
  }
  return [...days].map(([date, data]) => ({ date, data }));
}
