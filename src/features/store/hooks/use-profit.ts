/**
 * Profit summary for a day, week or month. Works offline: it uses the last data saved for that
 * period and includes sales and expenses recorded on this phone that have not synced yet.
 * @module features/store/hooks/use-profit
 */
import { useCallback, useMemo } from 'react';
import { useOfflineResource } from '@/lib/offline';
import { listSales, listStoreExpenses } from '../api/store-api';
import { applyProfitOps, type ProfitData } from '../logic/apply-ops';
import { periodRange } from '../logic/periods';
import { summarize, type ProfitSummary } from '../logic/profit';
import type { PeriodKind } from '../types';

const NONE: ProfitData = { sales: [], expenses: [] };
const TABLES = ['sales', 'store_expenses'] as const;

/**
 * Loads the sales and expenses inside one period and summarizes them.
 *
 * @param kind - `day`, `week` or `month`.
 * @param anchor - Any `YYYY-MM-DD` date inside the period.
 * @returns `summary`, the period `label`, `loading`, `error`, `stale` and `reload()`.
 */
export function useProfit(kind: PeriodKind, anchor: string) {
  const range = useMemo(() => periodRange(kind, anchor), [kind, anchor]);
  const fetcher = useCallback(async (): Promise<ProfitData> => {
    const window = { from: range.start, to: range.end };
    const [sales, expenses] = await Promise.all([
      listSales(window, 5000),
      listStoreExpenses(window),
    ]);
    return { sales, expenses };
  }, [range]);
  const overlay = useCallback(
    (base: ProfitData, ops: Parameters<typeof applyProfitOps>[1]) =>
      applyProfitOps(base, ops, range),
    [range],
  );
  const { data, loading, error, stale, reload } = useOfflineResource({
    key: `profit:${kind}:${range.label}`,
    tables: TABLES,
    fetcher,
    initial: NONE,
    overlay,
  });
  const summary: ProfitSummary = useMemo(() => summarize(data.sales, data.expenses), [data]);
  return { summary, label: range.label, loading, error, stale, reload };
}
