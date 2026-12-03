/**
 * Profit summary for a day, week or month.
 * @module features/store/hooks/use-profit
 */
import { useCallback, useMemo } from 'react';
import { listSales, listStoreExpenses } from '../api/store-api';
import { periodRange } from '../logic/periods';
import { summarize, type ProfitSummary } from '../logic/profit';
import type { PeriodKind, Sale, StoreExpense } from '../types';
import { useLoader } from './use-loader';

const NONE: { sales: Sale[]; expenses: StoreExpense[] } = { sales: [], expenses: [] };

/**
 * Loads the sales and expenses inside one period and summarizes them.
 *
 * @param kind - `day`, `week` or `month`.
 * @param anchor - Any `YYYY-MM-DD` date inside the period.
 * @returns `summary`, the period `label`, `loading`, `error` and `reload()`.
 */
export function useProfit(kind: PeriodKind, anchor: string) {
  const range = useMemo(() => periodRange(kind, anchor), [kind, anchor]);
  const fetcher = useCallback(async () => {
    const window = { from: range.start, to: range.end };
    const [sales, expenses] = await Promise.all([
      listSales(window, 5000),
      listStoreExpenses(window),
    ]);
    return { sales, expenses };
  }, [range]);
  const { data, loading, error, reload } = useLoader(fetcher, NONE);
  const summary: ProfitSummary = useMemo(() => summarize(data.sales, data.expenses), [data]);
  return { summary, label: range.label, loading, error, reload };
}
