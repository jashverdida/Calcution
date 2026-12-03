/**
 * Balance and totals for household entries. Pure functions, integer centavos only.
 * @module features/household/logic/balance
 */
import type { EntryType, HouseholdEntry } from '../types';

/** Entry fields the totals functions need (lets callers pass partial rows in tests). */
type Amounted = Pick<HouseholdEntry, 'type' | 'amountCentavos'>;

/** Totals per entry type, in centavos. */
export type TypeTotals = Record<EntryType, number>;

/** Totals for one category, in centavos. `net` = add - deduction - expense. */
export interface CategoryTotal extends TypeTotals {
  category: string;
  net: number;
}

/**
 * Signed effect of one entry on the balance.
 *
 * @example signedAmount({ type: 'expense', amountCentavos: 500 }) // -500
 */
export function signedAmount(entry: Amounted): number {
  return entry.type === 'add' ? entry.amountCentavos : -entry.amountCentavos;
}

/**
 * Running balance: sum of `add` minus `deduction` and `expense`.
 *
 * @param entries - Any list of entries (all-time or already filtered).
 * @returns Centavos; negative when more went out than came in.
 */
export function computeBalance(entries: readonly Amounted[]): number {
  return entries.reduce((sum, e) => sum + signedAmount(e), 0);
}

/** Sums amounts per entry type. Types with no entries are `0`. */
export function totalsByType(entries: readonly Amounted[]): TypeTotals {
  const totals: TypeTotals = { add: 0, deduction: 0, expense: 0 };
  for (const e of entries) totals[e.type] += e.amountCentavos;
  return totals;
}

/**
 * Totals per category, biggest outflow first (ties by name).
 *
 * @param entries - Entries to group.
 * @returns One row per category that appears in `entries`.
 */
export function totalsByCategory(
  entries: readonly (Amounted & Pick<HouseholdEntry, 'category'>)[],
): CategoryTotal[] {
  const map = new Map<string, CategoryTotal>();
  for (const e of entries) {
    const row =
      map.get(e.category) ??
      ({ category: e.category, add: 0, deduction: 0, expense: 0, net: 0 } as CategoryTotal);
    row[e.type] += e.amountCentavos;
    row.net += signedAmount(e);
    map.set(e.category, row);
  }
  const outflow = (r: CategoryTotal) => r.deduction + r.expense;
  return [...map.values()].sort(
    (a, b) => outflow(b) - outflow(a) || a.category.localeCompare(b.category),
  );
}
