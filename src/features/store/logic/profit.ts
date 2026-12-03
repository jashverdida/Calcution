/**
 * Profit summary: revenue minus cost of goods sold, minus store expenses. Pure, integer centavos.
 * Cost comes from the unit cost saved on each sale, so later product edits never change history.
 * @module features/store/logic/profit
 */
import type { Sale, StoreExpense } from '../types';
import { inPeriod, type PeriodRange } from './periods';

/** Result of {@link summarize}. All money in centavos. */
export interface ProfitSummary {
  /** Sum of qty x unit price. */
  revenue: number;
  /** Cost of goods sold: sum of qty x unit cost. */
  cost: number;
  /** revenue - cost. */
  grossProfit: number;
  /** Other store expenses (rent, electricity...). */
  expenses: number;
  /** grossProfit - expenses. Can be negative. */
  netProfit: number;
  /** Number of sales (transactions). */
  saleCount: number;
  /** Total pieces sold. */
  itemCount: number;
}

/**
 * Summarizes sales and expenses (already filtered to the period you care about).
 *
 * @param sales - Sales to count.
 * @param expenses - Store expenses to count.
 * @example
 * summarize([{ qty: 2, unitPriceCentavos: 1000, unitCostCentavos: 700 }], [{ amountCentavos: 100 }])
 * // { revenue: 2000, cost: 1400, grossProfit: 600, expenses: 100, netProfit: 500, ... }
 */
export function summarize(
  sales: readonly Pick<Sale, 'qty' | 'unitPriceCentavos' | 'unitCostCentavos'>[],
  expenses: readonly Pick<StoreExpense, 'amountCentavos'>[],
): ProfitSummary {
  const revenue = sales.reduce((sum, s) => sum + s.qty * s.unitPriceCentavos, 0);
  const cost = sales.reduce((sum, s) => sum + s.qty * s.unitCostCentavos, 0);
  const spent = expenses.reduce((sum, e) => sum + e.amountCentavos, 0);
  return {
    revenue,
    cost,
    grossProfit: revenue - cost,
    expenses: spent,
    netProfit: revenue - cost - spent,
    saleCount: sales.length,
    itemCount: sales.reduce((sum, s) => sum + s.qty, 0),
  };
}

/**
 * Summarizes only what happened inside a period.
 *
 * @param sales - All sales.
 * @param expenses - All store expenses.
 * @param range - Period from `periodRange`.
 */
export function summarizePeriod(
  sales: readonly Sale[],
  expenses: readonly StoreExpense[],
  range: PeriodRange,
): ProfitSummary {
  return summarize(
    sales.filter((s) => inPeriod(s.soldAt, range)),
    expenses.filter((e) => inPeriod(e.occurredAt, range)),
  );
}
